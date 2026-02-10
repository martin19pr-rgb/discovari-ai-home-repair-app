import { Outlet } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import MainNav from '@/components/main-nav';
import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';

const MainLayout = () => {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <MainNav />
      <main className="flex-1">
        <div className="container py-6">
          <Outlet />
        </div>
      </main>
      <SiteFooter />
      <Toaster />
    </div>
  );
};

export default MainLayout;
