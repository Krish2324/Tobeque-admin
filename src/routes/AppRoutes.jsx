import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';
import ProductList from '../pages/ProductList';
import ProductForm from '../pages/ProductForm';
import CategoryList from '../pages/CategoryList';
import OrderList from '../pages/OrderList';
import OrderDetail from '../pages/OrderDetail';
import CustomerList from '../pages/CustomerList';
import CustomerDetail from '../pages/CustomerDetail';
import CouponList from '../pages/CouponList';
import EventManagement from '../pages/EventManagement';
import InventoryList from '../pages/InventoryList';
import BannerList from '../pages/BannerList';
import ReviewList from '../pages/ReviewList';
import Reports from '../pages/Reports';
import Settings from '../pages/Settings';
import AdminLogs from '../pages/AdminLogs';
import SeasonCollection from '../pages/SeasonCollection';
import InquiryList from '../pages/InquiryList';
import JobApplicationList from '../pages/JobApplicationList';
import FAQList from '../pages/FAQList';
import RefundRequestList from '../pages/RefundRequestList';
import SubscriberList from '../pages/SubscriberList';
import BlogList from '../pages/BlogList';
import BlogForm from '../pages/BlogForm';
import JobPostingList from '../pages/JobPostingList';
import JobPostingForm from '../pages/JobPostingForm';
import CommunityStyleList from '../pages/CommunityStyleList';
import CommunityStyleForm from '../pages/CommunityStyleForm';
import AboutUsSettings from '../pages/AboutUsSettings';
import ContactUsAdmin from '../pages/ContactUsAdmin';
import PushNotifications from '../pages/PushNotifications';
import AccountDeletionRequestList from '../pages/AccountDeletionRequestList';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />

      {/* Private Admin Console Routes */}
      <Route path="/" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        
        {/* Products */}
        <Route path="products" element={<ProductList />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/edit/:id" element={<ProductForm />} />

        {/* Categories & Brands */}
        <Route path="categories" element={<CategoryList />} />

        {/* Orders */}
        <Route path="orders" element={<OrderList />} />
        <Route path="orders/:id" element={<OrderDetail />} />

        {/* Customers */}
        <Route path="customers" element={<CustomerList />} />
        <Route path="customers/:id" element={<CustomerDetail />} />

        {/* Coupons */}
        <Route path="coupons" element={<CouponList />} />

        {/* Event Management */}
        <Route path="event-management" element={<EventManagement />} />

        {/* Inventory Audit logs */}
        <Route path="inventory" element={<InventoryList />} />

        {/* Banner carousel uploads */}
        <Route path="banners" element={<BannerList />} />

        {/* Product Reviews */}
        <Route path="reviews" element={<ReviewList />} />

        {/* Customer Inquiries */}
        <Route path="inquiries" element={<InquiryList />} />

        {/* Job Applications */}
        <Route path="job-applications" element={<JobApplicationList />} />

        {/* FAQ Management */}
        <Route path="faqs" element={<FAQList />} />

        {/* Refund Requests */}
        <Route path="refund-requests" element={<RefundRequestList />} />

        {/* Account Deletion Requests (Google Play compliance) */}
        <Route path="account-deletions" element={<AccountDeletionRequestList />} />

        {/* Newsletter Subscribers */}
        <Route path="subscribers" element={<SubscriberList />} />

        {/* Financial Business Reports */}
        <Route path="reports" element={<Reports />} />

        {/* System & Profile Settings */}
        <Route path="settings" element={<Settings />} />

        {/* Season Collection */}
        <Route path="season-collection" element={<SeasonCollection />} />

        {/* Security Logs Audit Trail */}
        <Route path="logs" element={<AdminLogs />} />

        {/* Style Journal / Blog */}
        <Route path="style-journal" element={<BlogList />} />
        <Route path="style-journal/new" element={<BlogForm />} />
        <Route path="style-journal/edit/:id" element={<BlogForm />} />

        {/* About Us (CMS) */}
        <Route path="about-us" element={<AboutUsSettings />} />

        {/* Contact Us (CMS + Submissions) */}
        <Route path="contact-us" element={<ContactUsAdmin />} />

        {/* Job Postings (CMS) */}
        <Route path="job-postings" element={<JobPostingList />} />
        <Route path="job-postings/new" element={<JobPostingForm />} />
        <Route path="job-postings/edit/:id" element={<JobPostingForm />} />

        {/* Steal The Style (CMS) */}
        <Route path="community-styles" element={<CommunityStyleList />} />
        <Route path="community-styles/new" element={<CommunityStyleForm />} />
        <Route path="community-styles/edit/:id" element={<CommunityStyleForm />} />

        {/* Push Notifications */}
        <Route path="push-notifications" element={<PushNotifications />} />
      </Route>

      {/* Wildcard Fallback redirection */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
