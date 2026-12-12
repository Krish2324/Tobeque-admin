import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Ticket,
  Award,
  CheckCircle2,
  RefreshCw,
  Calendar,
  Plus,
  Edit,
  Trash2,
  Pause,
  Play,
  Check,
  Search,
  FilterX
} from 'lucide-react';
import api from '../services/api';
import Table from '../components/Table';
import Modal from '../components/Modal';
import StatsCard from '../components/StatsCard';
import { useNotification } from '../context/NotificationContext';
import { useCurrency } from '../context/CurrencyContext';

const STATUS_BADGE = {
  draft: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  active: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400',
  paused: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400',
  completed: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400'
};

const EventManagement = () => {
  const { showNotification } = useNotification();
  const { currencySymbol } = useCurrency();

  const [activeTab, setActiveTab] = useState('participants');
  const [loadingBase, setLoadingBase] = useState(true);
  const [loadingParticipants, setLoadingParticipants] = useState(true);

  const [events, setEvents] = useState([]);
  const [managers, setManagers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [eligibleCoupons, setEligibleCoupons] = useState([]);

  // Participants state
  const [participants, setParticipants] = useState([]);
  const [stats, setStats] = useState({
    totalRegistrations: 0,
    totalOtpVerified: 0,
    totalAssignedRewards: 0,
    totalRedeemedRewards: 0,
    remainingUnusedRewards: 0
  });

  // Filters
  const [filterSearch, setFilterSearch] = useState('');
  const [filterEventId, setFilterEventId] = useState('');
  const [filterCouponId, setFilterCouponId] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Event create/edit modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [evName, setEvName] = useState('');
  const [evDescription, setEvDescription] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evStatus, setEvStatus] = useState('active');
  const [evPromoIds, setEvPromoIds] = useState([]);
  const [evAllowAllManagers, setEvAllowAllManagers] = useState(true);
  const [evManagerIds, setEvManagerIds] = useState([]);
  const [evRegLimit, setEvRegLimit] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);

  const formatDiscount = (c) => {
    if (!c) return '-';
    return c.type === 'percentage' ? `${c.discountValue}% OFF` : `${currencySymbol}${c.discountValue} OFF`;
  };

  const loadBaseData = useCallback(async () => {
    setLoadingBase(true);
    try {
      const [evRes, mgrRes, cpRes, eligRes] = await Promise.all([
        api.get('/api/events'),
        api.get('/api/event-managers').catch(() => ({ data: { managers: [] } })),
        api.get('/api/coupons'),
        api.get('/api/coupons/event-eligible')
      ]);

      if (evRes.data?.success) setEvents(evRes.data.events || []);
      if (mgrRes.data?.managers) setManagers(mgrRes.data.managers || []);
      if (cpRes.data?.success) setCoupons(cpRes.data.coupons || []);
      if (eligRes.data?.success) setEligibleCoupons(eligRes.data.coupons || []);
    } catch (err) {
      console.error('Error loading event management base data:', err);
      showNotification(err.response?.data?.error || 'Failed to load event management data.', 'error');
    } finally {
      setLoadingBase(false);
    }
  }, [showNotification]);

  const loadParticipants = useCallback(async () => {
    setLoadingParticipants(true);
    try {
      const params = {};
      if (filterEventId) params.eventId = filterEventId;
      if (filterCouponId) params.couponId = filterCouponId;
      if (filterStatus && filterStatus !== 'all') params.redemptionStatus = filterStatus;
      if (filterStartDate) params.startDate = filterStartDate;
      if (filterEndDate) params.endDate = filterEndDate;
      if (filterSearch.trim()) params.search = filterSearch.trim();

      const res = await api.get('/api/events/participants', { params });
      if (res.data?.success) {
        setParticipants(res.data.participants || []);
        if (res.data.stats) setStats(res.data.stats);
      }
    } catch (err) {
      console.error('Error loading event participants:', err);
      showNotification(err.response?.data?.error || 'Failed to load registered event users.', 'error');
    } finally {
      setLoadingParticipants(false);
    }
  }, [filterEventId, filterCouponId, filterStatus, filterStartDate, filterEndDate, filterSearch, showNotification]);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    loadParticipants();
  }, [loadParticipants]);

  const handleRefreshAll = () => {
    loadBaseData();
    loadParticipants();
  };

  const clearFilters = () => {
    setFilterSearch('');
    setFilterEventId('');
    setFilterCouponId('');
    setFilterStatus('all');
    setFilterStartDate('');
    setFilterEndDate('');
  };

  const hasActiveFilters =
    Boolean(filterSearch) ||
    Boolean(filterEventId) ||
    Boolean(filterCouponId) ||
    filterStatus !== 'all' ||
    Boolean(filterStartDate) ||
    Boolean(filterEndDate);

  const openEventModal = (ev = null) => {
    if (ev) {
      setEditingEvent(ev);
      setEvName(ev.name || '');
      setEvDescription(ev.description || '');
      setEvDate(ev.eventDate ? ev.eventDate.substring(0, 10) : '');
      setEvStatus(ev.status || 'draft');
      setEvPromoIds((ev.promoCodes || []).map((c) => String(c.id || c._id)));
      setEvAllowAllManagers(ev.allowAllManagers !== false);
      setEvManagerIds((ev.assignedManagers || []).map((m) => String(m.id || m._id)));
      setEvRegLimit(ev.registrationLimit ? String(ev.registrationLimit) : '');
    } else {
      setEditingEvent(null);
      setEvName('');
      setEvDescription('');
      setEvDate(new Date().toISOString().substring(0, 10));
      setEvStatus('active');
      setEvPromoIds(eligibleCoupons.map((c) => String(c.id || c._id)));
      setEvAllowAllManagers(true);
      setEvManagerIds([]);
      setEvRegLimit('');
    }
    setEventModalOpen(true);
  };

  const toggleId = (id, setter) => {
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!evName.trim() || !evDate) {
      showNotification('Event name and date are required.', 'warning');
      return;
    }
    if (evPromoIds.length === 0) {
      showNotification('Please select at least one eligible promotional code.', 'warning');
      return;
    }

    setSavingEvent(true);
    try {
      const payload = {
        name: evName.trim(),
        description: evDescription.trim(),
        eventDate: evDate,
        status: evStatus,
        promoCodes: evPromoIds,
        allowAllManagers: evAllowAllManagers,
        assignedManagers: evAllowAllManagers ? [] : evManagerIds,
        registrationLimit: evRegLimit === '' ? null : parseInt(evRegLimit, 10)
      };

      if (editingEvent) {
        await api.put(`/api/events/${editingEvent.id}`, payload);
        showNotification('Event updated successfully.', 'success');
      } else {
        await api.post('/api/events', payload);
        showNotification('Event created successfully.', 'success');
      }
      setEventModalOpen(false);
      loadBaseData();
    } catch (err) {
      showNotification(err.response?.data?.error || 'Failed to save event.', 'error');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleQuickStatus = async (ev, nextStatus) => {
    try {
      await api.put(`/api/events/${ev.id}/status`, { status: nextStatus });
      showNotification(`Event "${ev.name}" marked as ${nextStatus}.`, 'success');
      loadBaseData();
    } catch (err) {
      showNotification(err.response?.data?.error || 'Failed to update event status.', 'error');
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete event "${ev.name}"?`)) return;
    try {
      await api.delete(`/api/events/${ev.id}`);
      showNotification(`Event "${ev.name}" deleted.`, 'success');
      loadBaseData();
    } catch (err) {
      showNotification(err.response?.data?.error || 'Failed to delete event.', 'error');
    }
  };

  const participantColumns = [
    {
      header: 'Registered User',
      accessor: (row) => `${row.firstName || ''} ${row.lastName || ''}`.trim() || row.studentName || '-',
      cell: (row) => {
        const fullName = `${row.firstName || ''} ${row.lastName || ''}`.trim() || row.studentName || '-';
        return (
          <div className="space-y-0.5">
            <div className="font-bold text-slate-800 dark:text-white">{fullName}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {row.firstName ? `First: ${row.firstName}` : ''}{row.lastName ? ` · Last: ${row.lastName}` : ''}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">{row.phone}</div>
            <div className="text-[11px] text-slate-400">{row.email}</div>
          </div>
        );
      }
    },
    {
      header: 'Assigned Promo Code',
      accessor: (row) => row.coupon?.code || '-',
      cell: (row) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300 font-extrabold text-xs tracking-wider uppercase">
              {row.coupon?.code || '-'}
            </span>
          </div>
          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {formatDiscount(row.coupon)}
            {row.coupon?.minOrderAmount > 0 ? ` · Min ${currencySymbol}${row.coupon.minOrderAmount}` : ''}
          </div>
        </div>
      )
    },
    {
      header: 'Promo Status',
      accessor: 'assignmentStatus',
      cell: (row) => {
        const st = row.assignmentStatus;
        const badgeStyle =
          st === 'redeemed'
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400'
            : st === 'unused'
            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400'
            : st === 'reserved'
            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400'
            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';

        const label =
          st === 'unused'
            ? 'Assigned (Unused)'
            : st === 'redeemed'
            ? 'Redeemed'
            : st === 'unassigned'
            ? 'Not Assigned'
            : st;

        return (
          <div className="space-y-1">
            <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${badgeStyle}`}>
              {label}
            </span>
            {row.redeemedOrder?.orderNumber && (
              <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                Order #{row.redeemedOrder.orderNumber}
              </div>
            )}
          </div>
        );
      }
    },
    {
      header: 'Verification & SMS',
      accessor: (row) => (row.otpVerified ? 'Verified' : 'Pending'),
      cell: (row) => (
        <div className="space-y-1">
          <span
            className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
              row.otpVerified
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400'
                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400'
            }`}
          >
            OTP: {row.otpVerified ? 'Verified' : 'Pending'}
          </span>
          <div>
            <span
              title={row.smsError || ''}
              className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                row.smsStatus === 'sent'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400'
              }`}
            >
              SMS: {row.smsStatus || 'pending'}
            </span>
          </div>
        </div>
      )
    },
    {
      header: 'Registered By',
      accessor: (row) => row.eventManager?.name || '-',
      cell: (row) => (
        <div className="space-y-0.5">
          <div className="font-semibold text-slate-700 dark:text-slate-200">
            {row.eventManager?.name || '-'}
          </div>
          {row.eventManager?.username && (
            <div className="text-[11px] text-slate-400">@{row.eventManager.username}</div>
          )}
          {row.event?.name && (
            <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">
              Event: {row.event.name}
            </div>
          )}
        </div>
      )
    },
    {
      header: 'Registered At',
      accessor: (row) => new Date(row.createdAt).toLocaleString(),
      cell: (row) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {new Date(row.createdAt).toLocaleString()}
        </span>
      )
    }
  ];

  const modalCouponsList = (() => {
    const map = new Map(eligibleCoupons.map((c) => [String(c.id || c._id), c]));
    if (editingEvent?.promoCodes) {
      editingEvent.promoCodes.forEach((c) => {
        const key = String(c.id || c._id);
        if (!map.has(key)) map.set(key, c);
      });
    }
    return Array.from(map.values());
  })();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Event Management</h1>
          <p className="text-xs text-slate-450 dark:text-slate-400 font-medium">
            View users registered from the event form, track assigned promo codes, and manage event campaigns
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('participants')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'participants'
                ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            Registered Users &amp; Promo Codes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'events'
                ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            Events ({events.length})
          </button>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="btn-secondary py-2 px-3 rounded-xl text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${(loadingBase || loadingParticipants) ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard
          title="Total Registrations"
          value={stats.totalRegistrations}
          icon={Users}
          color="brand"
          description="From event form"
        />
        <StatsCard
          title="OTP Verified Users"
          value={stats.totalOtpVerified}
          icon={CheckCircle2}
          color="sky"
          description="Confirmed mobile numbers"
        />
        <StatsCard
          title="Assigned Promo Codes"
          value={stats.totalAssignedRewards}
          icon={Ticket}
          color="amber"
          description={`${stats.remainingUnusedRewards} unused`}
        />
        <StatsCard
          title="Redeemed Promo Codes"
          value={stats.totalRedeemedRewards}
          icon={Award}
          color="emerald"
          description="Used on checkout orders"
        />
      </div>

      {/* TAB 1: REGISTERED USERS & ASSIGNED PROMO CODES */}
      {activeTab === 'participants' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="glass-card p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search user name, phone, email, or promo code..."
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  className="form-input pl-9 text-xs"
                />
              </div>

              <select
                value={filterCouponId}
                onChange={(e) => setFilterCouponId(e.target.value)}
                className="form-input text-xs h-[38px] py-1 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">All Promo Codes</option>
                {coupons.map((c) => (
                  <option key={c.id || c._id} value={c.id || c._id}>
                    {c.code} ({formatDiscount(c)})
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="form-input text-xs h-[38px] py-1 bg-slate-50 dark:bg-slate-800"
              >
                <option value="all">All Promo Statuses</option>
                <option value="unused">Assigned (Unused)</option>
                <option value="redeemed">Redeemed</option>
                <option value="pending_otp">Pending OTP</option>
              </select>

              {events.length > 0 ? (
                <select
                  value={filterEventId}
                  onChange={(e) => setFilterEventId(e.target.value)}
                  className="form-input text-xs h-[38px] py-1 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="">All Events</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={filterStartDate}
                    onChange={(e) => setFilterStartDate(e.target.value)}
                    title="Start Date"
                    className="form-input text-xs w-1/2"
                  />
                  <input
                    type="date"
                    value={filterEndDate}
                    onChange={(e) => setFilterEndDate(e.target.value)}
                    title="End Date"
                    className="form-input text-xs w-1/2"
                  />
                </div>
              )}
            </div>

            {(events.length > 0 || hasActiveFilters) && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {events.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">Date range:</span>
                    <input
                      type="date"
                      value={filterStartDate}
                      onChange={(e) => setFilterStartDate(e.target.value)}
                      className="form-input text-xs w-auto"
                    />
                    <span className="text-xs text-slate-400">to</span>
                    <input
                      type="date"
                      value={filterEndDate}
                      onChange={(e) => setFilterEndDate(e.target.value)}
                      className="form-input text-xs w-auto"
                    />
                  </div>
                )}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 ml-auto cursor-pointer"
                  >
                    <FilterX className="w-3.5 h-3.5" />
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Participants Table */}
          <div className="glass-card p-6">
            <Table
              columns={participantColumns}
              data={participants}
              loading={loadingParticipants}
              exportFileName="event-registrations"
            />
          </div>
        </div>
      )}

      {/* TAB 2: EVENTS */}
      {activeTab === 'events' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-card p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Promo codes marked <strong>Show on Event Registration Form</strong> in Promo Codes automatically appear on the Event Registration Form. You can also configure named events below.
            </p>
            <button
              type="button"
              onClick={() => openEventModal()}
              className="btn-primary py-2.5 px-4 rounded-xl text-xs font-semibold shrink-0"
            >
              <Plus className="w-4 h-4" />
              Create Event
            </button>
          </div>

          <div className="glass-card p-6">
            {loadingBase && events.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading events...</div>
            ) : events.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No named events configured</p>
                <p className="text-xs text-slate-400">
                  Registrations still work directly using promo codes enabled for the Event Registration Form.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200/50 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/70 dark:bg-slate-850/50 text-slate-600 dark:text-slate-300 uppercase font-bold tracking-wider text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-center">Participants</th>
                      <th className="px-4 py-3 text-center">Assigned</th>
                      <th className="px-4 py-3 text-center">Redeemed</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {events.map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-800 dark:text-white">{ev.name}</div>
                          {ev.description && (
                            <div className="text-[11px] text-slate-400 truncate max-w-xs">{ev.description}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {new Date(ev.eventDate).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase ${STATUS_BADGE[ev.status] || STATUS_BADGE.draft}`}>
                            {ev.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center font-bold">{ev.stats?.participantCount ?? 0}</td>
                        <td className="px-4 py-3 text-center font-bold text-indigo-600">{ev.stats?.assignedRewardCount ?? 0}</td>
                        <td className="px-4 py-3 text-center font-bold text-emerald-600">{ev.stats?.redeemedRewardCount ?? 0}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setFilterEventId(ev.id);
                              setActiveTab('participants');
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold uppercase hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            View Users
                          </button>
                          <button
                            type="button"
                            onClick={() => openEventModal(ev)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            title="Edit Event"
                          >
                            <Edit className="w-3.5 h-3.5 inline" />
                          </button>
                          {ev.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => handleQuickStatus(ev, 'paused')}
                              className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700"
                              title="Pause Event"
                            >
                              <Pause className="w-3.5 h-3.5 inline" />
                            </button>
                          ) : ev.status !== 'completed' ? (
                            <button
                              type="button"
                              onClick={() => handleQuickStatus(ev, 'active')}
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                              title="Activate Event"
                            >
                              <Play className="w-3.5 h-3.5 inline" />
                            </button>
                          ) : null}
                          {ev.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatus(ev, 'completed')}
                              className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700"
                              title="Mark Completed"
                            >
                              <Check className="w-3.5 h-3.5 inline" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(ev)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                            title="Delete Event"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Event Modal */}
      <Modal
        isOpen={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={editingEvent ? `Edit Event: ${editingEvent.name}` : 'Create Event'}
      >
        <form onSubmit={handleSaveEvent} className="space-y-4 text-xs">
          <div>
            <label className="form-label text-xs">Event Name *</label>
            <input
              type="text"
              required
              value={evName}
              onChange={(e) => setEvName(e.target.value)}
              className="form-input text-xs"
            />
          </div>
          <div>
            <label className="form-label text-xs">Description</label>
            <textarea
              rows={2}
              value={evDescription}
              onChange={(e) => setEvDescription(e.target.value)}
              className="form-input text-xs"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="form-label text-xs">Event Date *</label>
              <input
                type="date"
                required
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="form-input text-xs"
              />
            </div>
            <div>
              <label className="form-label text-xs">Status</label>
              <select
                value={evStatus}
                onChange={(e) => setEvStatus(e.target.value)}
                className="form-input text-xs h-[38px] py-1"
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="form-label text-xs">Registration Limit</label>
              <input
                type="number"
                min="1"
                placeholder="Unlimited"
                value={evRegLimit}
                onChange={(e) => setEvRegLimit(e.target.value)}
                className="form-input text-xs"
              />
            </div>
          </div>

          <div>
            <label className="form-label text-xs">Event Promotional Codes *</label>
            {modalCouponsList.length === 0 ? (
              <p className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
                No event-eligible promo codes found. Enable &quot;Show on Event Registration Form&quot; in Promo Codes first.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 space-y-1.5">
                {modalCouponsList.map((c) => {
                  const idStr = String(c.id || c._id);
                  return (
                    <label key={idStr} className="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                      <input
                        type="checkbox"
                        checked={evPromoIds.includes(idStr)}
                        onChange={() => toggleId(idStr, setEvPromoIds)}
                      />
                      <span className="font-bold text-slate-800 dark:text-white">{c.code}</span>
                      <span className="text-slate-500">({formatDiscount(c)})</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={evAllowAllManagers}
                onChange={(e) => setEvAllowAllManagers(e.target.checked)}
              />
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Allow All Active Event Managers
              </span>
            </label>
            {!evAllowAllManagers && managers.length > 0 && (
              <div className="mt-2 max-h-32 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl p-2 space-y-1">
                {managers.map((m) => (
                  <label key={m.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={evManagerIds.includes(m.id)}
                      onChange={() => toggleId(m.id, setEvManagerIds)}
                    />
                    <span>{m.name} (@{m.username})</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={savingEvent} className="btn-primary w-full py-2.5 text-xs font-semibold">
            {savingEvent ? 'Saving...' : editingEvent ? 'Update Event' : 'Create Event'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default EventManagement;
