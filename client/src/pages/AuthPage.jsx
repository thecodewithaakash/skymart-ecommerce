import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getErrorMessage } from "../api.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { login, register: createAccount } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {},
  });

  const submit = async (values) => {
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) await createAccount(values);
      else await login({ email: values.email, password: values.password });

      const next = searchParams.get("next");
      navigate(next?.startsWith("/") && !next.startsWith("//") ? next : "/", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-aside">
        <Link className="brand brand-light" to="/">sky<span>mart</span><i>.</i></Link>
        <div className="auth-aside-copy">
          <span className="eyebrow">A LITTLE MORE YOU</span>
          <h1>Find your<br />kind of <em>everyday.</em></h1>
          <p>{isRegister ? "Create your account and add your first good find to the collection." : "Sign in for a more personal way to discover the pieces you’ll love."}</p>
        </div>
        <span className="auth-aside-foot">GOOD STYLE. BETTER EVERYDAY.</span>
      </div>

      <div className="auth-form-side">
        <Link className="back-link" to="/"><ArrowLeft size={16} /> Back to the shop</Link>
        <div className="auth-form-wrap">
          <span className="auth-icon"><LockKeyhole size={19} /></span>
          <span className="eyebrow">{isRegister ? "YOUR SKY MART ACCOUNT" : "WELCOME BACK"}</span>
          <h2>{isRegister ? "Make it yours." : "Good to see you."}</h2>
          <p className="auth-intro">{isRegister ? "A few details and you’re in." : "Sign in to pick up right where you left off."}</p>

          {error && <div className="form-alert" role="alert">{error}</div>}

          <form className="form-stack" onSubmit={handleSubmit(submit)} noValidate>
            {isRegister && (
              <>
                <label className="field">
                  <span>Your name</span>
                  <input
                    autoComplete="name"
                    placeholder="e.g. Aanya Sharma"
                    {...register("name", {
                      required: "Please enter your name.",
                      minLength: { value: 3, message: "Your name needs at least 3 characters." },
                      maxLength: { value: 100, message: "Your name is too long." },
                    })}
                  />
                  {errors.name && <small className="field-error">{errors.name.message}</small>}
                </label>
              </>
            )}
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register("email", {
                  required: "Please enter your email.",
                  pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email address." },
                })}
              />
              {errors.email && <small className="field-error">{errors.email.message}</small>}
            </label>
            <label className="field">
              <span>Password</span>
              <div className="password-input">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  placeholder="At least 8 characters"
                  {...register("password", {
                    required: "Please enter your password.",
                    minLength: { value: 8, message: "Use at least 8 characters." },
                    maxLength: { value: 64, message: "Password must be 64 characters or fewer." },
                  })}
                />
                <button type="button" className="password-toggle" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && <small className="field-error">{errors.password.message}</small>}
            </label>
            <button className="button button-dark auth-submit" type="submit" disabled={submitting}>
              {submitting ? "One moment…" : isRegister ? "Create your account" : "Sign in"}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="auth-switch">
            {isRegister ? "Already have an account?" : "New to SkyMart?"}
            {" "}
            <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
          </div>
          <p className="auth-legal">By continuing, you agree to shop thoughtfully and wear what feels like you.</p>
        </div>
      </div>
    </section>
  );
}
