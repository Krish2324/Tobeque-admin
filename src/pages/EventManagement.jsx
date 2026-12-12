import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Ticket,
  Award,
  CheckCircle2,
  RefreshCw,
  Calendar,
  Search,
  FilterX
} from 'lucide-react';
import api from '../services/api';
import Table from '../components/Table';
import StatsCard from '../components/StatsCard';
import { useNotification } from '../context/NotificationContext';
import { useCurrency } from '../context/CurrencyContext';

const EventManagement = () => {
  const { showNotification } = useNotification();
  const { currencySymbol } = useCurrency();

  const [activeTab, setActiveTab] = useState('participants');
  const [loadingBase, setLoadingBase] = useState(true);
  const [loadingParticipants, setLoadingParticipants] = useState(true);

  const [events, setEvents] = useState([]);
  const [coupons, setCoupons] = useState([]);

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

  const formatDiscount = (c) => {
    if (!c) return '-';
    return c.type === 'percentage' ? `${c.discountValue}% OFF` : `${currencySymbol}${c.discountValue} OFF`;
  };

  const loadBaseData = useCallback(async () => {
    setLoadingBase(true);
    try {
      const [evRes, cpRes] = await Promise.all([
        api.get('/api/events'),
        api.get('/api/coupons')
      ]);

      if (evRes.data?.success) setEvents(evRes.data.events || []);
      if (cpRes.data?.success) setCoupons(cpRes.data.coupons || []);
    } catch (err) {
      console.error('Error loading event management data:', err);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Event Management</h1>
          <p className="text-xs text-slate-450 dark:text-slate-400 font-medium">
            View users registered from the event form, their assigned promo codes, and registration counts per event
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

      {/* TAB 2: EVENTS (READ-ONLY SUMMARY) */}
      {activeTab === 'events' && (
        <div className="glass-card p-6">
          {loadingBase && events.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading events...</div>
          ) : events.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No events found</p>
              <p className="text-xs text-slate-400">
                Users registered through the event form are shown under Registered Users &amp; Promo Codes.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/50 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 dark:bg-slate-850/50 text-slate-600 dark:text-slate-300 uppercase font-bold tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5">Event Name</th>
                    <th className="px-5 py-3.5 text-center">Registered Users</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="px-5 py-4 font-bold text-slate-800 dark:text-white">
                        {ev.name}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300 font-bold">
                          {ev.stats?.participantCount ?? 0}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setFilterEventId(ev.id);
                            setActiveTab('participants');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          View Users
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EventManagement;
