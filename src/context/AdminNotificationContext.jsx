import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import {
  getAdminNotifications,
  markAdminNotificationAsRead,
  markAllAdminNotificationsAsRead,
  getAdminNotificationStreamUrl
} from '../services/adminNotificationService';

const AdminNotificationContext = createContext(null);
const ALERTED_STORAGE_KEY = 'admin_alerted_order_notifs';

const readAlertedIds = () => {
  try {
    const raw = sessionStorage.getItem(ALERTED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
};

const writeAlertedIds = (idSet) => {
  try {
    sessionStorage.setItem(ALERTED_STORAGE_KEY, JSON.stringify([...idSet].slice(-60)));
  } catch {
    // Ignore storage quota errors
  }
};

const getNotifKey = (n) => String(n?._id || n?.orderNumber || '');

export const AdminNotificationProvider = ({ children }) => {
  const { token } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);
  const [newOrderPopup, setNewOrderPopup] = useState(null);

  const eventSourceRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const knownIdsRef = useRef(new Set());
  const alertedIdsRef = useRef(readAlertedIds());
  const initializedRef = useRef(false);

  const dismissOrderPopup = useCallback(() => {
    setNewOrderPopup(null);
  }, []);

  // Show popup & auto-open notification panel only when a brand-new order arrives
  const triggerNewOrderAlert = useCallback((notif) => {
    if (!notif || notif.isRead) return;
    const key = getNotifKey(notif);
    if (!key || alertedIdsRef.current.has(key)) return;

    alertedIdsRef.current.add(key);
    writeAlertedIds(alertedIdsRef.current);

    setNewOrderPopup(notif);
    setNotifPanelOpen(true);
  }, []);

  // ── Fetch notifications list & unread count ──────────────────────────────
  const fetchNotifications = useCallback(async (isBackground = false) => {
    if (!token) return;
    if (!isBackground) setLoading(true);
    try {
      const res = await getAdminNotifications({ limit: 30 });
      if (res.success && res.data) {
        const list = res.data.notifications || [];
        setNotifications(list);
        setUnreadCount(typeof res.data.unreadCount === 'number' ? res.data.unreadCount : 0);

        if (!initializedRef.current) {
          // Baseline existing notifications silently on initial load
          initializedRef.current = true;
          list.forEach((item) => {
            const k = getNotifKey(item);
            if (k) knownIdsRef.current.add(k);
          });
        } else {
          // Subsequent polls: alert only when a genuinely new unread order arrives
          const newlyArrivedUnread = list.filter((item) => {
            const k = getNotifKey(item);
            return k && !knownIdsRef.current.has(k) && !item.isRead;
          });
          list.forEach((item) => {
            const k = getNotifKey(item);
            if (k) knownIdsRef.current.add(k);
          });
          if (newlyArrivedUnread.length > 0) {
            triggerNewOrderAlert(newlyArrivedUnread[0]);
          }
        }
      }
    } catch (err) {
      console.error('[AdminNotifications] Failed to load notifications:', err);
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, [token, triggerNewOrderAlert]);

  // ── Mark a single notification as read ────────────────────────────────────
  const markAsRead = useCallback(async (id) => {
    if (!id) return;
    // Optimistic UI update
    setNotifications((prev) =>
      prev.map((item) => (item._id === id ? { ...item, isRead: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    setNewOrderPopup((prev) => (prev && prev._id === id ? null : prev));

    try {
      await markAdminNotificationAsRead(id);
    } catch (err) {
      console.error('[AdminNotifications] Failed to mark as read:', err);
      // Re-sync on failure
      fetchNotifications(true);
    }
  }, [fetchNotifications]);

  // ── Mark all unread notifications as read ─────────────────────────────────
  const markAllAsRead = useCallback(async () => {
    // Optimistic UI update
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
    setNewOrderPopup(null);

    try {
      await markAllAdminNotificationsAsRead();
    } catch (err) {
      console.error('[AdminNotifications] Failed to mark all as read:', err);
      // Re-sync on failure
      fetchNotifications(true);
    }
  }, [fetchNotifications]);

  // ── Real-Time SSE Stream Setup ────────────────────────────────────────────
  const connectSSE = useCallback(() => {
    if (!token) return;

    const streamUrl = getAdminNotificationStreamUrl();
    if (!streamUrl) return;

    // Close any prior connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    try {
      const es = new EventSource(streamUrl);
      eventSourceRef.current = es;

      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);

          if (payload.event === 'new_order_notification' && payload.notification) {
            const newNotif = payload.notification;
            const k = getNotifKey(newNotif);
            if (k) knownIdsRef.current.add(k);

            // Prepend new notification avoiding duplicates
            setNotifications((prev) => {
              if (prev.some((n) => n._id === newNotif._id || (n.orderNumber && n.orderNumber === newNotif.orderNumber))) {
                return prev;
              }
              return [newNotif, ...prev];
            });

            // Update badge count
            if (typeof payload.unreadCount === 'number') {
              setUnreadCount(payload.unreadCount);
            } else {
              setUnreadCount((prev) => prev + 1);
            }

            // Show floating popup & open notification panel
            triggerNewOrderAlert(newNotif);
          } else if (payload.event === 'read_status_changed') {
            setNotifications((prev) =>
              prev.map((n) => (n._id === payload.notificationId ? { ...n, isRead: true } : n))
            );
            setNewOrderPopup((prev) =>
              prev && prev._id === payload.notificationId ? null : prev
            );
            if (typeof payload.unreadCount === 'number') {
              setUnreadCount(payload.unreadCount);
            }
          } else if (payload.event === 'all_read') {
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(0);
            setNewOrderPopup(null);
          }
        } catch (parseErr) {
          // Ignore comments or keepalive messages
        }
      };

      es.onerror = () => {
        // Browser EventSource automatically attempts reconnection; we schedule a fallback re-init
        if (eventSourceRef.current) {
          eventSourceRef.current.close();
          eventSourceRef.current = null;
        }
        if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = setTimeout(() => {
          connectSSE();
        }, 5000);
      };
    } catch (err) {
      console.warn('[AdminNotifications] SSE connection init error:', err);
    }
  }, [token, triggerNewOrderAlert]);

  // Connect & load on login/mount
  useEffect(() => {
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      setNotifPanelOpen(false);
      setNewOrderPopup(null);
      knownIdsRef.current.clear();
      initializedRef.current = false;
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      return;
    }

    fetchNotifications(false);
    connectSSE();

    // Fallback sync interval every 15 seconds so delayed/dropped SSE still surfaces new orders promptly
    const interval = setInterval(() => {
      fetchNotifications(true);
    }, 15000);

    // Refresh immediately on window focus or tab visibility restore
    const onFocus = () => {
      fetchNotifications(true);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchNotifications(true);
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [token, fetchNotifications, connectSSE]);

  const value = {
    notifications,
    unreadCount,
    loading,
    notifPanelOpen,
    setNotifPanelOpen,
    newOrderPopup,
    dismissOrderPopup,
    markAsRead,
    markAllAsRead,
    refreshNotifications: fetchNotifications
  };

  return (
    <AdminNotificationContext.Provider value={value}>
      {children}
    </AdminNotificationContext.Provider>
  );
};

export const useAdminNotifications = () => {
  const context = useContext(AdminNotificationContext);
  if (!context) {
    throw new Error('useAdminNotifications must be used within an AdminNotificationProvider');
  }
  return context;
};
