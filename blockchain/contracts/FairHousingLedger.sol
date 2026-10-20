// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title FairHousingLedger
 * @dev Immutable, tamper-proof registry for housing records, leases, compliance events, and document hashes.
 * Stores cryptographically secure hashes and audit metadata without exposing PII.
 */
contract FairHousingLedger {
    struct HousingRecord {
        string recordId;
        string recordType;        // e.g. "LEASE", "PROPERTY", "DOCUMENT", "APPLICATION", "COMPLAINT"
        string recordHash;        // SHA-256 hash of the record data
        uint256 timestamp;
        string actor;             // Role or pseudonym identifier (e.g. "ADMIN", "LANDLORD_01")
        string previousRecordHash;// Chain-linking hash for chronological integrity
        uint256 blockNumber;
    }

    address public owner;
    uint256 public recordCount;
    string public latestRecordHash;

    // Index mappings
    mapping(string => HousingRecord) private recordsById;
    mapping(string => bool) private recordExists;
    HousingRecord[] private allRecords;

    // Events
    event RecordAdded(
        string indexed recordId,
        string recordType,
        string recordHash,
        uint256 timestamp,
        string actor,
        string previousRecordHash,
        uint256 blockNumber
    );

    event RecordVerified(
        string indexed recordId,
        bool isValid,
        uint256 timestamp
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only contract owner can execute this");
        _;
    }

    constructor() {
        owner = msg.sender;
        latestRecordHash = "GENESIS_BLOCK_00000000000000000000000000000000000000000000000000000000";
    }

    /**
     * @notice Append a tamper-proof record to the housing ledger
     * @param recordId Unique record identifier (e.g. LEASE001)
     * @param recordType Type category (e.g. LEASE, DOCUMENT, AUDIT)
     * @param recordHash Cryptographic SHA-256 hash of canonical record state
     * @param actor Authorized identity or role performing the transaction
     */
    function addRecord(
        string memory recordId,
        string memory recordType,
        string memory recordHash,
        string memory actor
    ) public returns (uint256) {
        require(bytes(recordId).length > 0, "Record ID cannot be empty");
        require(bytes(recordHash).length > 0, "Record Hash cannot be empty");
        require(!recordExists[recordId], "Record ID already committed to ledger. Immutability violation.");

        string memory prevHash = latestRecordHash;

        HousingRecord memory newRecord = HousingRecord({
            recordId: recordId,
            recordType: recordType,
            recordHash: recordHash,
            timestamp: block.timestamp,
            actor: actor,
            previousRecordHash: prevHash,
            blockNumber: block.number
        });

        recordsById[recordId] = newRecord;
        recordExists[recordId] = true;
        allRecords.push(newRecord);
        latestRecordHash = recordHash;
        recordCount++;

        emit RecordAdded(
            recordId,
            recordType,
            recordHash,
            block.timestamp,
            actor,
            prevHash,
            block.number
        );

        return recordCount;
    }

    /**
     * @notice Cryptographically verify if a provided record state matches the on-chain ledger
     * @param recordId Unique identifier to verify
     * @param recordHash SHA-256 hash to test against ledger
     * @return isValid Boolean indicating cryptographic match
     * @return timestamp Committed timestamp
     * @return committedHash The actual on-chain hash recorded
     */
    function verifyRecord(
        string memory recordId,
        string memory recordHash
    ) public returns (bool isValid, uint256 timestamp, string memory committedHash) {
        require(recordExists[recordId], "Record does not exist in ledger");
        HousingRecord memory r = recordsById[recordId];

        isValid = (keccak256(abi.encodePacked(r.recordHash)) == keccak256(abi.encodePacked(recordHash)));
        emit RecordVerified(recordId, isValid, block.timestamp);
        return (isValid, r.timestamp, r.recordHash);
    }

    /**
     * @notice Retrieve record by ID
     */
    function getRecord(string memory recordId) public view returns (HousingRecord memory) {
        require(recordExists[recordId], "Record does not exist in ledger");
        return recordsById[recordId];
    }

    /**
     * @notice Retrieve record by zero-based index
     */
    function getRecordByIndex(uint256 index) public view returns (HousingRecord memory) {
        require(index < allRecords.length, "Index out of bounds");
        return allRecords[index];
    }

    /**
     * @notice Retrieve total records stored in the ledger
     */
    function getRecordCount() public view returns (uint256) {
        return recordCount;
    }

    /**
     * @notice Retrieve all committed records (for explorer view)
     */
    function getAllRecords() public view returns (HousingRecord[] memory) {
        return allRecords;
    }
}
