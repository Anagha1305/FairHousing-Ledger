import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Building, MapPin, Bed, Bath, User } from 'lucide-react';
import { propertyService, landlordService, brokerService, purchaseIntentService, purchaseTransactionService } from '../services/housingServices';
import { StatusBadge } from '../components/StatusBadge';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useAuth } from '../context/AuthContext';

export const PropertiesPage = () => {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [landlords, setLandlords] = useState([]);
  const [brokers, setBrokers] = useState([]);
  const [purchaseIntents, setPurchaseIntents] = useState([]);
  const [saleTransactions, setSaleTransactions] = useState([]);
  const [purchaseForm, setPurchaseForm] = useState({ city: '', state: '', property_type: '', max_budget: '', notes: '' });
  const [purchaseError, setPurchaseError] = useState('');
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
    listing_type: 'Rent',
    monthly_rent_price: '',
    sale_price: '',
    bedrooms: 2,
    bathrooms: 1.0,
    owner_id: 'LAND001',
    broker_code: '',
    deal_value: '',
    deal_duration: '',
    status: 'Active',
  });

  const loadProperties = async () => {
    try {
      setLoading(true);
      const res = await propertyService.getAll({ search, status: statusFilter });
      setProperties(res.data || res);
      const lRes = await landlordService.getAll();
      setLandlords(lRes.data || lRes);
      const bRes = await brokerService.list(); setBrokers(bRes.data || []);
      if (user?.role === 'LANDLORD') {
        const [me, intents, sales] = await Promise.all([landlordService.getMe(), purchaseIntentService.list(), purchaseTransactionService.list()]);
        setFormData(prev => ({ ...prev, owner_id: me.data.landlord_id })); setPurchaseIntents(intents.data || []); setSaleTransactions(sales.data || []);
      }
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

  const handlePurchaseIntent = async (e) => {
    e.preventDefault(); setPurchaseError('');
    try {
      await purchaseIntentService.create({ ...purchaseForm, max_budget: purchaseForm.max_budget ? Number(purchaseForm.max_budget) : null });
      setPurchaseForm({ city: '', state: '', property_type: '', max_budget: '', notes: '' });
      const refreshed = await purchaseIntentService.list(); setPurchaseIntents(refreshed.data || []);
    } catch (err) { setPurchaseError(err.response?.data?.detail || 'Could not save purchase interest.'); }
  };

  const closeSale = async (id) => {
    try { await purchaseTransactionService.close(id); const result = await purchaseTransactionService.list(); setSaleTransactions(result.data || []); loadProperties(); }
    catch (err) { alert(err.response?.data?.detail || 'Could not close sale') }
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
        listing_type: 'Rent',
        monthly_rent_price: '',
        sale_price: '',
        bedrooms: 2,
        bathrooms: 1.0,
        owner_id: 'LAND001',
        broker_code: '',
        deal_value: '',
        deal_duration: '',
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
      listing_type: prop.listing_type === 'Sell' ? 'Sell' : 'Rent',
      monthly_rent_price: prop.monthly_rent_price ?? '',
      sale_price: prop.sale_price ?? '',
      bedrooms: prop.bedrooms,
      bathrooms: prop.bathrooms,
      owner_id: prop.owner_id,
      broker_code: prop.broker_code || '',
      deal_value: prop.deal_value ?? '',
      deal_duration: prop.deal_duration || '',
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
          <p className="text-xs text-slate-500 mt-1">Register a property, assign its owner and broker, then choose whether you want to rent, buy, or sell it.</p>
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
          <span>{user?.role === 'LANDLORD' ? 'Add My Property' : 'Register New Property'}</span>
        </button>
      </div>

      {user?.role === 'LANDLORD' && <section className="grid gap-4 lg:grid-cols-[1fr_1.2fr]"><form onSubmit={handlePurchaseIntent} className="space-y-3 rounded-xl border border-violet-200 bg-white p-5"><div><h2 className="font-semibold text-slate-900">Looking to buy?</h2><p className="mt-1 text-xs text-slate-500">Save your purchase criteria separately from properties you rent or sell.</p></div><div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium text-slate-600">City<input required value={purchaseForm.city} onChange={e => setPurchaseForm({ ...purchaseForm, city: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label><label className="text-xs font-medium text-slate-600">State<input value={purchaseForm.state} onChange={e => setPurchaseForm({ ...purchaseForm, state: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label></div><div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium text-slate-600">Property type<select value={purchaseForm.property_type} onChange={e => setPurchaseForm({ ...purchaseForm, property_type: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"><option value="">Any type</option>{['Apartment','Condo','Single Family','Studio','Penthouse'].map(v => <option key={v}>{v}</option>)}</select></label><label className="text-xs font-medium text-slate-600">Maximum budget<input type="number" min="0" value={purchaseForm.max_budget} onChange={e => setPurchaseForm({ ...purchaseForm, max_budget: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label></div><label className="block text-xs font-medium text-slate-600">Notes<textarea value={purchaseForm.notes} onChange={e => setPurchaseForm({ ...purchaseForm, notes: e.target.value })} rows={2} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label>{purchaseError && <p className="text-xs text-rose-600">{purchaseError}</p>}<button className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800">Save purchase interest</button></form><div className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Your purchase interests</h2><div className="mt-3 space-y-2">{purchaseIntents.map(i => <div key={i.intent_id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm"><span className="font-medium text-slate-800">{i.city}{i.state ? ', ' + i.state : ''} · {i.property_type || 'Any type'}</span><span className="text-slate-500">{i.max_budget ? 'Up to $' + Number(i.max_budget).toLocaleString() : 'No budget set'}</span></div>)}{purchaseIntents.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No purchase interests saved.</p>}</div></div></section>}

      {user?.role === 'LANDLORD' && saleTransactions.some(t => t.status === 'Payment Submitted') && <section className="rounded-xl border border-emerald-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Sale closings</h2><p className="mt-1 text-xs text-slate-500">Review the tenant’s offline payment reference, then record the sale as closed.</p><div className="mt-3 space-y-2">{saleTransactions.filter(t => t.status === 'Payment Submitted').map(t => <div key={t.transaction_id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 px-4 py-3"><div><p className="text-sm font-semibold text-slate-800">{properties.find(p => p.property_id === t.property_id)?.address || t.property_id} · ${Number(t.sale_price).toLocaleString()}</p><p className="text-xs text-slate-600">Tenant: {t.tenant_id} · Payment reference: {t.payment_reference}</p></div><button onClick={() => closeSale(t.transaction_id)} className="rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white">Confirm and close sale</button></div>)}</div></section>}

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
                <th className="py-3 px-4">Landlord action</th>
                <th className="py-3 px-4">Asking price</th>
                <th className="py-3 px-4">Bed / Bath</th>
                <th className="py-3 px-4">Owner / Landlord</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="9" className="text-center py-10 text-slate-400">
                    Loading property records from database...
                  </td>
                </tr>
              ) : properties.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-10 text-slate-400">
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
                    <td className="py-3 px-4"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-800">{p.listing_type === 'Sell' ? 'Sell' : 'Rent'}</span></td>
                    <td className="py-3 px-4">{p.listing_type === 'Sell' ? (p.sale_price ? '$' + Number(p.sale_price).toLocaleString() : '—') : (p.monthly_rent_price ? '$' + Number(p.monthly_rent_price).toLocaleString() + '/mo' : '—')}</td>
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
          <div><label className="block font-medium text-slate-700 mb-1">Listing type</label><select value={formData.listing_type || 'Rent'} onChange={e => setFormData({ ...formData, listing_type: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"><option value="Rent">Rent this property</option><option value="Sell">Sell this property</option></select><p className="mt-1 text-[11px] text-slate-500">Use the separate “Looking to buy?” form to save a purchase interest.</p></div>
          {formData.listing_type === 'Sell' ? <label className="block font-medium text-slate-700">Sale price ($)<input type="number" min="0" value={formData.sale_price ?? ''} onChange={e => setFormData({ ...formData, sale_price: e.target.value ? Number(e.target.value) : null })} className="mt-1 w-full rounded-lg border bg-slate-50 px-3 py-2" /></label> : <label className="block font-medium text-slate-700">Monthly rent ($)<input type="number" min="0" value={formData.monthly_rent_price ?? ''} onChange={e => setFormData({ ...formData, monthly_rent_price: e.target.value ? Number(e.target.value) : null })} className="mt-1 w-full rounded-lg border bg-slate-50 px-3 py-2" /></label>}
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
          {user?.role === 'LANDLORD' ? <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-3 text-xs text-emerald-800">This property will be registered to your landlord account.</div> : <div>
            <label className="block font-medium text-slate-700 mb-1">Landlord / Owner</label>
            <select value={formData.owner_id} onChange={(e) => setFormData({ ...formData, owner_id: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800">{landlords.map((l) => <option key={l.landlord_id} value={l.landlord_id}>{l.name} ({l.landlord_id})</option>)}</select>
          </div>}
          <div className="grid grid-cols-2 gap-3">
            <label className="block font-medium text-slate-700">Broker / broker code<select value={formData.broker_code || ''} onChange={e => setFormData({ ...formData, broker_code: e.target.value })} className="mt-1 w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg"><option value="">No broker</option>{brokers.map(b => <option key={b.broker_code} value={b.broker_code}>{b.name} ({b.broker_code})</option>)}</select></label>
          </div>
          <div className="grid grid-cols-2 gap-3"><label className="block font-medium text-slate-700">Deal value (%)<input type="number" min="0" step="0.1" value={formData.deal_value ?? ''} onChange={e => setFormData({ ...formData, deal_value: e.target.value ? Number(e.target.value) : null })} className="mt-1 w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg" /></label><label className="block font-medium text-slate-700">Deal duration<input value={formData.deal_duration || ''} onChange={e => setFormData({ ...formData, deal_duration: e.target.value })} className="mt-1 w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg" placeholder="e.g. 1 month" /></label></div>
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
          <div><label className="block font-medium text-slate-700 mb-1">Listing type</label><select value={formData.listing_type || 'Rent'} onChange={e => setFormData({ ...formData, listing_type: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"><option value="Rent">Rent this property</option><option value="Sell">Sell this property</option></select></div>
          {formData.listing_type === 'Sell' ? <label className="block font-medium text-slate-700">Sale price ($)<input type="number" min="0" value={formData.sale_price ?? ''} onChange={e => setFormData({ ...formData, sale_price: e.target.value ? Number(e.target.value) : null })} className="mt-1 w-full rounded-lg border bg-slate-50 px-3 py-2" /></label> : <label className="block font-medium text-slate-700">Monthly rent ($)<input type="number" min="0" value={formData.monthly_rent_price ?? ''} onChange={e => setFormData({ ...formData, monthly_rent_price: e.target.value ? Number(e.target.value) : null })} className="mt-1 w-full rounded-lg border bg-slate-50 px-3 py-2" /></label>}
          <div className="grid grid-cols-2 gap-3"><label className="block font-medium text-slate-700">Owner / Landlord<select value={formData.owner_id || ''} onChange={e => setFormData({ ...formData, owner_id: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">{landlords.map(l => <option key={l.landlord_id} value={l.landlord_id}>{l.name} ({l.landlord_id})</option>)}</select></label><label className="block font-medium text-slate-700">Broker code<select value={formData.broker_code || ''} onChange={e => setFormData({ ...formData, broker_code: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"><option value="">No broker</option>{brokers.map(b => <option key={b.broker_code} value={b.broker_code}>{b.name} ({b.broker_code})</option>)}</select></label></div>
          <div className="grid grid-cols-2 gap-3"><label className="block font-medium text-slate-700">Broker deal value (%)<input type="number" min="0" step="0.1" value={formData.deal_value ?? ''} onChange={e => setFormData({ ...formData, deal_value: e.target.value ? Number(e.target.value) : null })} className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2" /></label><label className="block font-medium text-slate-700">Broker deal duration<input value={formData.deal_duration || ''} onChange={e => setFormData({ ...formData, deal_duration: e.target.value })} placeholder="e.g. 1 month" className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2" /></label></div>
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
