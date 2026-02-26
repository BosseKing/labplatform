import { LoginPage } from '../components/auth/LoginPage';

// No props are required for LoginPage, so use an empty object type
export default function Login(_props: Record<string, never>) {
  return <LoginPage />;
}
