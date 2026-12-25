import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

import './styles/variables.css';
import './styles/reset.css';
import './styles/themes.css';
import './styles/animations.css';
import './styles/typography.css';
import './styles/global.css';
import './styles/utilities.css';

import './styles/components/Button.css';
import './styles/components/Input.css';
import './styles/components/Sidebar.css';
import './styles/components/Navbar.css';
import './styles/components/Modal.css';
import './styles/components/DataTable.css';
import './styles/components/StatusBadge.css';
import './styles/components/ProjectCard.css';
import './styles/components/JSONViewer.css';
import './styles/components/Toast.css';

import './styles/pages/LandingPage.css';
import './styles/pages/AuthPage.css';
import './styles/pages/DashboardPage.css';
import './styles/pages/ProjectsPage.css';
import './styles/pages/EventsPage.css';
import './styles/pages/InspectorPage.css';
import './styles/pages/AnalyticsPage.css';
import './styles/pages/WorkspacePage.css';
import './styles/pages/SettingsPage.css';

import './styles/responsive.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
