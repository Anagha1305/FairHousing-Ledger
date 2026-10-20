import hashlib
import json
from typing import List, Dict, Any, Optional

def sha256_hash(data: str) -> str:
    """Computes SHA-256 hexadecimal digest of input string."""
    if not isinstance(data, bytes):
        data = data.encode("utf-8")
    return hashlib.sha256(data).hexdigest()

def combine_hashes(left: str, right: str) -> str:
    """Combines two hashes strictly in order: H(left + right)."""
    return sha256_hash(left + right)

class MerkleTree:
    """
    Cryptographic Merkle Tree implementing tree building, proof generation,
    and mathematical integrity verification according to standard blockchain protocols.
    """

    def __init__(self, leaves: Optional[List[str]] = None):
        self.raw_leaves: List[str] = leaves or []
        self.levels: List[List[str]] = []
        self.leaf_hashes: List[str] = []
        if self.raw_leaves:
            self.build_tree(self.raw_leaves)

    def build_tree(self, leaves: List[str]):
        """Constructs the full Merkle Tree from a list of leaf data strings or record hashes."""
        self.raw_leaves = leaves
        # If input looks like raw hex SHA-256 (64 chars), use directly, else hash it
        self.leaf_hashes = [
            leaf if (len(leaf) == 64 and all(c in "0123456789abcdefABCDEF" for c in leaf))
            else sha256_hash(leaf)
            for leaf in leaves
        ]

        if not self.leaf_hashes:
            # Default empty root
            self.levels = [[sha256_hash("EMPTY_TREE")]]
            return

        current_level = self.leaf_hashes.copy()
        self.levels = [current_level]

        while len(current_level) > 1:
            next_level = []
            for i in range(0, len(current_level), 2):
                left = current_level[i]
                if i + 1 < len(current_level):
                    right = current_level[i + 1]
                else:
                    # Odd number of nodes: duplicate the rightmost node
                    right = left
                parent = combine_hashes(left, right)
                next_level.append(parent)
            current_level = next_level
            self.levels.append(current_level)

    def get_root(self) -> str:
        """Returns the Merkle Root hash."""
        if not self.levels or not self.levels[-1]:
            return sha256_hash("EMPTY_TREE")
        return self.levels[-1][0]

    def get_leaf_index(self, target_hash: str) -> int:
        """Finds index of a leaf hash."""
        for idx, h in enumerate(self.leaf_hashes):
            if h.lower() == target_hash.lower():
                return idx
        return -1

    def generate_proof(self, target_hash: str) -> List[Dict[str, str]]:
        """
        Generates Merkle audit path (proof) for a given leaf hash.
        Returns list of sibling hashes with relative position ('left' or 'right').
        """
        index = self.get_leaf_index(target_hash)
        if index == -1:
            return []

        proof: List[Dict[str, str]] = []
        current_idx = index

        # Traverse from leaf level up to the level below root
        for level in self.levels[:-1]:
            is_right_child = (current_idx % 2 == 1)
            sibling_idx = current_idx - 1 if is_right_child else current_idx + 1

            if sibling_idx < len(level):
                sibling_hash = level[sibling_idx]
            else:
                # Odd node duplication
                sibling_hash = level[current_idx]

            proof.append({
                "position": "left" if is_right_child else "right",
                "hash": sibling_hash,
            })
            current_idx //= 2

        return proof

    @staticmethod
    def verify_proof(leaf_hash: str, proof: List[Dict[str, str]], expected_root: str) -> bool:
        """
        Mathematically verifies if a leaf hash and proof reconstruct the expected Merkle Root.
        """
        computed_hash = leaf_hash
        for step in proof:
            sibling = step["hash"]
            if step["position"] == "left":
                computed_hash = combine_hashes(sibling, computed_hash)
            else:
                computed_hash = combine_hashes(computed_hash, sibling)

        return computed_hash.lower() == expected_root.lower()

    def get_tree_structure(self) -> Dict[str, Any]:
        """
        Returns structured tree representation for frontend interactive visualization.
        """
        return {
            "root": self.get_root(),
            "depth": len(self.levels),
            "leafCount": len(self.leaf_hashes),
            "leaves": [
                {
                    "index": i,
                    "raw": self.raw_leaves[i] if i < len(self.raw_leaves) else "",
                    "hash": h
                }
                for i, h in enumerate(self.leaf_hashes)
            ],
            "levels": [
                [{"hash": node, "short": node[:8] + "..." + node[-6:]} for node in lvl]
                for lvl in self.levels
            ]
        }
