import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import './App.css';
import Ticketing from './components/Ticketing';
import SharePointDemo from './demo/SharePointDemo';

export default function App() {

  return (
    <BrowserRouter>
      <div className="App">
          <Routes>
            <Route path="/" element={<Ticketing />} />
                  <Route path="/ticketing" element={<Ticketing />} />
                  {/* Demo mode: simulated SharePoint intranet page hosting the widget on mock data.
                      /demo      -> widget as a floating help popup
                      /demo/full -> widget embedded inline as a full-width web part */}
                  <Route path="/demo" element={<SharePointDemo mode="popup" />} />
                  <Route path="/demo/full" element={<SharePointDemo mode="inline" />} />
                  <Route path="/demo/expanded" element={<SharePointDemo mode="expanded" />} />
          </Routes>
      </div>
    </BrowserRouter>
  );
}
