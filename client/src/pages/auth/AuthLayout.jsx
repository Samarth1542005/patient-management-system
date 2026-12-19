import Brand from "../../components/shared/Brand";
import ThemeToggle from "../../components/shared/ThemeToggle";
import "../public.css";

export default function AuthLayout({ title, description, children }) {
  return <div className="auth-shell">
    <header><Brand /><ThemeToggle /></header>
    <main className="auth-main">
      <section className="auth-form">
        <div>
          <h1>{title}</h1>
          <p role="status">{description}</p>
        </div>
        {children}
      </section>
    </main>
  </div>;
}
