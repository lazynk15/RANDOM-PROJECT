import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/ui/Panel.jsx';

export default function NotFound() {
  return (
    <EmptyState icon={Compass} title="Page not found">
      <Link to="/" className="link">Return to the overview</Link>
    </EmptyState>
  );
}
