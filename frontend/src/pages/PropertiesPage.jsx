import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Building, MapPin, Bed, Bath, User } from 'lucide-react';
import { propertyService, landlordService } from '../services/housingServices';
import { StatusBadge } from '../components/StatusBadge';
import { Modal, ConfirmDialog } from '../components/Modal';

export const PropertiesPage = () => {
  const [properties, setProperties] = useState([]);
  const [landlords, setLandlords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    property_id: '',
    address: '',
    city: '',
    state: '',
    country: 'USA',
    property_type: 'Apartment',
    bedrooms: 2,
    bathrooms: 1.0,
    owner_id: 'LAND001',
    status: 'Active',
  });

  const loadProperties = async () => {
    try {
      setLoading(true);
      const res = await propertyService.getAll({ search, status: statusFilter });
      setProperties(res.data || res);
      const lRes = await landlordService.getAll();
      setLandlords(lRes.data || lRes);
    } catch (err) {
      console.error('Error fetching properties:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadProperties();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await propertyService.create(formData);
      setCreateModalOpen(false);
      loadProperties();
      setFormData({
        property_id: '',
        address: '',
        city: '',
        state: '',
        country: 'USA',
        property_type: 'Apartment',
        bedrooms: 2,
        bathrooms: 1.0,
        owner_id: 'LAND001',
        status: 'Active',
      });
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to create property');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedProperty) return;
    try {
      await propertyService.update(selectedProperty.property_id, formData);
      setEditModalOpen(false);
      loadProperties();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update property');
    }
  };

  const handleSoftDelete = async () => {
    if (!selectedProperty) return;
    try {
      await propertyService.softDelete(selectedProperty.property_id);
      loadProperties();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete property');
    }
  };

  const openEditModal = (prop) => {
    setSelectedProperty(prop);
    setFormData({
      property_id: prop.property_id,
      address: prop.address,
      city: prop.city,
      state: prop.state,
      country: prop.country,
      property_type: prop.property_type,
      bedrooms: prop.bedrooms,
      bathrooms: prop.bathrooms,
      owner_id: prop.owner_id,
      status: prop.status,
    });
    setEditModalOpen(true);
  };

  const openDeleteDialog = (prop) => {
    setSelectedProperty(prop);
    setDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Property Registry</h1>
          <p className="text-xs text-slate-500 mt-1">
            Registered residential dwellings with immutable ownership history. Soft deletes preserve ledger auditability.
          </p>
        </div>
        <button
          onClick={() => {
            const nextId = `PROP00${properties.length + 1}`;
            setFormData((prev) => ({ ...prev, property_id: nextId }));
            setCreateModalOpen(true);
          }}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Property</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search address, ID, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
          />
        </form>

        <div className="flex items-center space-x-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Rented">Rented</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Property Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold text-[11px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Property ID</th>
                <th className="py-3 px-4">Address & Location</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Bed / Bath</th>
                <th className="py-3 px-4">Owner / Landlord</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-slate-400">
                    Loading property records from database...
                  </td>
                </tr>
              ) : properties.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-slate-400">
                    No property records found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                properties.map((p) => (
                  <tr key={p.property_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">{p.property_id}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{p.address}</div>
                      <div className="text-[11px] text-slate-400 flex items-center space-x-1 mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{p.city}, {p.state} ({p.country})</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">{p.property_type}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3 text-slate-500">
                        <span className="flex items-center space-x-1">
                          <Bed className="w-3.5 h-3.5 text-slate-400" />
                          <span>{p.bedrooms}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Bath className="w-3.5 h-3.5 text-slate-400" />
                          <span>{p.bathrooms}</span>
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      {p.owner_id || 'Unassigned'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(p)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Edit Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openDeleteDialog(p)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                        title="Soft Delete (Set Inactive)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} title="Register New Housing Property">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Property ID</label>
            <input
              type="text"
              required
              value={formData.property_id}
              onChange={(e) => setFormData({ ...formData, property_id: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              placeholder="e.g. PROP006"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Street Address</label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              placeholder="e.g. 500 Oak Avenue"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                required
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                placeholder="e.g. Seattle"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">State / Province</label>
              <input
                type="text"
                required
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                placeholder="e.g. WA"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Type</label>
              <select
                value={formData.property_type}
                onChange={(e) => setFormData({ ...formData, property_type: e.target.value })}
                className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              >
                <option value="Apartment">Apartment</option>
                <option value="Condo">Condo</option>
                <option value="Single Family">Single Family</option>
                <option value="Studio">Studio</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Bedrooms</label>
              <input
                type="number"
                min="1"
                value={formData.bedrooms}
                onChange={(e) => setFormData({ ...formData, bedrooms: parseInt(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Bathrooms</label>
              <input
                type="number"
                step="0.5"
                min="1"
                value={formData.bathrooms}
                onChange={(e) => setFormData({ ...formData, bathrooms: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Landlord / Owner</label>
            <select
              value={formData.owner_id}
              onChange={(e) => setFormData({ ...formData, owner_id: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
            >
              {landlords.map((l) => (
                <option key={l.landlord_id} value={l.landlord_id}>
                  {l.name} ({l.landlord_id})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-xs"
            >
              Create Property
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={editModalOpen} onClose={() => setEditModalOpen(false)} title={`Edit Property ${selectedProperty?.property_id}`}>
        <form onSubmit={handleUpdate} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Address</label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                required
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              >
                <option value="Active">Active</option>
                <option value="Rented">Rented</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Soft Delete Dialog */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleSoftDelete}
        title="Soft Delete Property"
        message={`Are you sure you want to deactivate ${selectedProperty?.property_id}? The status will be set to Inactive. In adherence with blockchain governance, historical records and ledger hashes will remain immutably preserved.`}
        confirmText="Deactivate Property"
        isDestructive={true}
      />
    </div>
  );
};

export default PropertiesPage;
