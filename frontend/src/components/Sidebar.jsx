import { Github, Target, LayoutDashboard } from 'lucide-react';

export default function Sidebar() {
  return (
    <aside className="w-16 sm:w-20 lg:w-56 bg-navy-light border-r border-border-color p-4 flex flex-col items-center lg:items-start">
      <div className="flex items-center space-x-2 mb-10">
        <Target className="text-accent-blue h-8 w-8" />
        <h2 className="hidden lg:block text-xl font-bold">SubIntel</h2>
      </div>
      <nav className="space-y-4">
        <a href="#" className="flex items-center space-x-2 text-text-secondary hover:text-text-primary">
          <LayoutDashboard />
          <span className="hidden lg:block">Dashboard</span>
        </a>
      </nav>
      <div className="mt-auto">
         <a href="https://github.com/" target="_blank" rel="noreferrer" className="flex items-center space-x-2 text-text-secondary hover:text-text-primary">
            <Github />
            <span className="hidden lg:block">GitHub</span>
         </a>
      </div>
    </aside>
  );
}