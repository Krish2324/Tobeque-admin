import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  Ticket,
  ShoppingBag,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  ExternalLink,
  Trash2
} from 'lucide-react';
import api from '../services/api';
import { useNotification } from '../context/NotificationContext';
import { useCurrency } from '../context/CurrencyContext';
import { useAuth } from '../context/AuthContext';
import DeleteModal from '../components/DeleteModal';

const CustomerDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const { currencySymbol } = useCurrency();
  const { admin } = useAuth();

  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [promoAssignments, setPromoAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [promoDeleteTarget, setPromoDeleteTarget] = useState(null);

  const fetchCustomerDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/customers/${id}`);
      if (res.data?.success) {
        setCustomer(res.data.customer);
        setOrders(res.data.orders || []);
        setPromoAssignments(res.data.promoAssignments || []);
      }
    } catch (err) {
      console.error('Error loading customer detail:', err);
      showNotification(err.response?.data?.error || 'Failed to load customer details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showNotification]);

  useEffect(() => {
    fetchCustomerDetail();
  }, [fetchCustomerDetail]);

  const handleToggleStatus = async () => {
    if (!customer) return;
    const nextStatus = customer.status === 'active' ? 'blocked' : 'active';
    try {
      const res = await api.put(`/api/customers/${customer.id}/status`, { status: nextStatus });
      if (res.data?.success) {
        showNotification(`Customer account ${nextStatus === 'active' ? 'activated' : 'blocked'} successfully!`, 'success');
        setCustomer((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      }
    } catch (err) {
      showNotification(err.response?.data?.error || 'Failed to update customer status.', 'error');
    } finally {
      setStatusModalOpen(false);
    }
  };

  const handleDeletePromoAssignment = async () => {
    if (!customer || !promoDeleteTarget) return;
    try {
      const res = await api.delete(`/api/customers/${customer.id}/promos/${promoDeleteTarget.id}`);
      if (res.data?.success) {
        showNotification(res.data.message || 'Assigned coupon deleted successfully!', 'success');
        setPromoAssignments((prev) => prev.filter((item) => item.id !== promoDeleteTarget.id));
      }
    } catch (err) {
      showNotification(err.response?.data?.error || 'Failed to delete assigned coupon.', 'error');
    } finally {
      setPromoDeleteTarget(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="w-9 h-9 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-400">Loading customer details...</span>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="glass-card p-10 text-center space-y-4">
        <p className="text-base font-bold text-slate-800 dark:text-white">Customer not found</p>
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="btn-secondary text-xs px-4 py-2 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Customers
        </button>
      </div>
    );
  }

  const fullName = `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || customer.phone || 'Customer';
  const initials = `${customer.firstName?.substring(0, 1).toUpperCase() || ''}${customer.lastName?.substring(0, 1).toUpperCase() || ''}` || 'U';

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/customers')}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title="Back to Customers"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Customer Details</h1>
            <p className="text-xs text-slate-450 dark:text-slate-400 font-medium">ID: #{customer.id}</p>
          </div>
        </div>

        {['superadmin', 'manager'].includes(admin?.role) && (
          <button
            type="button"
            onClick={() => setStatusModalOpen(true)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              customer.status === 'active'
                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-400'
                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400'
            }`}
          >
            {customer.status === 'active' ? (
              <>
                <ShieldAlert className="w-4 h-4" />
                Block Account
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Activate Account
              </>
            )}
          </button>
        )}
      </div>

      {/* Profile Overview Card */}
      <div className="glass-card p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-brand-500/10 text-brand-650 flex items-center justify-center font-bold text-xl overflow-hidden shrink-0">
            {customer.profilePhoto ? (
              <img src={customer.profilePhoto} alt={fullName} className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white truncate">{fullName}</h2>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              First Name: <strong className="text-slate-700 dark:text-slate-200">{customer.firstName || '-'}</strong> · Last Name:{' '}
              <strong className="text-slate-700 dark:text-slate-200">{customer.lastName || '-'}</strong>
            </div>
            <span
              className={`inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                customer.status === 'active'
                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                  : 'bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400'
              }`}
            >
              {customer.status}
            </span>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Contact Information</div>
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{customer.email || 'No email'}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{customer.phone || 'No phone'}</span>
            {customer.phoneVerified && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" />
                Verified
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Joined {new Date(customer.createdAt).toLocaleString()}</span>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            Saved Address
          </div>
          {customer.shippingAddress || customer.address ? (
            <div className="text-slate-600 dark:text-slate-300 space-y-0.5 leading-relaxed">
              <p>{customer.shippingAddress || customer.address}</p>
              <p>
                {[customer.shippingCity || customer.city, customer.shippingState || customer.state, customer.shippingZipCode || customer.zipCode]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>
          ) : (
            <p className="text-slate-400 italic">No address saved yet.</p>
          )}
        </div>
      </div>

      {/* Event Assigned Promo Codes */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Ticket className="w-4 h-4 text-violet-600" />
            Event Assigned Promo Codes ({promoAssignments.length})
          </h3>
        </div>

        {promoAssignments.length === 0 ? (
          <div className="text-center py-8 text-xs font-semibold text-slate-450 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            No event promo codes assigned to this customer.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/50 dark:border-slate-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 dark:bg-slate-850/50 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200/40 dark:border-slate-800">
                  <th className="px-4 py-3">Promo Code</th>
                  <th className="px-4 py-3">Offer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned On</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Redeemed Order</th>
                  {['superadmin', 'manager'].includes(admin?.role) && (
                    <th className="px-4 py-3 text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {promoAssignments.map((pa) => {
                  const st = pa.status;
                  const statusClass =
                    st === 'redeemed'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400'
                      : st === 'unused'
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400'
                      : st === 'reserved'
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400';

                  return (
                    <tr key={pa.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300 font-extrabold uppercase tracking-wider">
                          {pa.coupon?.code || '-'}
                        </span>
                        {pa.event?.name && (
                          <div className="text-[10px] text-slate-400 mt-1">Event: {pa.event.name}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-200">
                        {pa.coupon
                          ? pa.coupon.type === 'percentage'
                            ? `${pa.coupon.discountValue}% OFF`
                            : `${currencySymbol}${pa.coupon.discountValue} OFF`
                          : '-'}
                        {pa.coupon?.minOrderAmount > 0 && (
                          <div className="text-[10px] text-slate-400 font-normal">
                            Min {currencySymbol}{pa.coupon.minOrderAmount}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${statusClass}`}>
                          {st === 'unused' ? 'Assigned (Unused)' : st}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                        {pa.assignedAt ? new Date(pa.assignedAt).toLocaleString() : '-'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                        {pa.coupon?.expiryDate ? new Date(pa.coupon.expiryDate).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-4 py-3.5">
                        {pa.redeemedOrder?.orderNumber ? (
                          <Link
                            to={`/orders/${pa.redeemedOrder.id || pa.redeemedOrder._id}`}
                            className="inline-flex items-center gap-1 font-bold text-brand-600 hover:underline"
                          >
                            #{pa.redeemedOrder.orderNumber}
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      {['superadmin', 'manager'].includes(admin?.role) && (
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setPromoDeleteTarget(pa)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-400 text-[11px] font-semibold transition-colors cursor-pointer"
                            title="Delete Coupon"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Purchase History Orders */}
      <div className="glass-card p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-brand-500" />
          Order History ({orders.length})
        </h3>

        {orders.length === 0 ? (
          <div className="text-center py-8 text-xs font-semibold text-slate-450 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            No purchases recorded for this customer account.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/50 dark:border-slate-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 dark:bg-slate-850/50 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200/40 dark:border-slate-800">
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Promo Used</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3.5 font-bold text-slate-800 dark:text-white">{ord.orderNumber}</td>
                    <td className="px-4 py-3.5 font-extrabold text-slate-800 dark:text-white">
                      {currencySymbol}{parseFloat(ord.totalAmount || 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5">
                      {ord.couponCode ? (
                        <span className="px-2 py-0.5 rounded bg-violet-50 text-violet-700 font-bold text-[10px]">
                          {ord.couponCode}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 uppercase font-semibold text-slate-600 dark:text-slate-300">
                      {ord.paymentStatus}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-[10px] uppercase font-bold text-brand-600 bg-brand-500/10 px-2 py-0.5 rounded">
                        {ord.orderStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        to={`/orders/${ord.id}`}
                        className="inline-flex items-center gap-1 text-brand-600 font-semibold hover:underline"
                      >
                        View Order
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DeleteModal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        onConfirm={handleToggleStatus}
        title={customer.status === 'active' ? 'Block Customer Account' : 'Activate Customer Account'}
        message={`Are you sure you want to ${customer.status === 'active' ? 'block' : 'activate'} the account for "${customer.email || customer.phone || fullName}"?`}
      />

      <DeleteModal
        isOpen={Boolean(promoDeleteTarget)}
        onClose={() => setPromoDeleteTarget(null)}
        onConfirm={handleDeletePromoAssignment}
        title="Delete Customer Promo Code"
        message={`Are you sure you want to remove promo code "${promoDeleteTarget?.coupon?.code || ''}" from "${fullName}"? They will no longer be able to use this coupon.`}
      />
    </div>
  );
};

export default CustomerDetail;
