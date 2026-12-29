import { Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from '../pages/HomePage';
import { ProductsPage } from '../pages/ProductsPage';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { ComparePage } from '../pages/ComparePage';
import { EnquiryPage } from '../pages/EnquiryPage';
import { AboutPage } from '../pages/AboutPage';
import { CustomerLoginPage } from '../pages/CustomerLoginPage';
import { CustomerAccountPage } from '../pages/CustomerAccountPage';
import { AdminGuard } from '../components/admin/AdminGuard';
import { AdminLayout } from '../components/admin/AdminLayout';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminProductsPage } from '../pages/admin/AdminProductsPage';
import { AdminProductFormPage } from '../pages/admin/AdminProductFormPage';
import { AdminCategoriesPage } from '../pages/admin/AdminCategoriesPage';
import { AdminEnquiriesPage } from '../pages/admin/AdminEnquiriesPage';
import { AdminPaymentsPage } from '../pages/admin/AdminPaymentsPage';
import { AdminPagesContentPage } from '../pages/admin/AdminPagesContentPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';
import { AdminDiagnosticsPage } from '../pages/admin/AdminDiagnosticsPage';
import { AdminCrmPipelinePage } from '../pages/admin/AdminCrmPipelinePage';
import { AdminCrmCustomersPage } from '../pages/admin/AdminCrmCustomersPage';
import { AdminCrmTasksPage } from '../pages/admin/AdminCrmTasksPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Storefront routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/products" element={<ProductsPage />} />
      <Route path="/products/:id" element={<ProductDetailPage />} />
      <Route path="/compare" element={<ComparePage />} />
      <Route path="/enquiry" element={<EnquiryPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/login" element={<CustomerLoginPage />} />
      <Route path="/account" element={<CustomerAccountPage />} />

      {/* Admin routes */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<AdminGuard />}>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="products/new" element={<AdminProductFormPage />} />
          <Route path="products/:id" element={<AdminProductFormPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="enquiries" element={<AdminEnquiriesPage />} />
          <Route path="crm" element={<AdminCrmPipelinePage />} />
          <Route path="crm/customers" element={<AdminCrmCustomersPage />} />
          <Route path="crm/tasks" element={<AdminCrmTasksPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="pages" element={<AdminPagesContentPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="diagnostics" element={<AdminDiagnosticsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
