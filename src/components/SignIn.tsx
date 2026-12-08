import { useState, type FormEvent } from "react";
import { SEATS, passwordMatches, type Role } from "../lib/auth";

type SignInProps = {
  onSignIn: (role: Role) => void;
};

export function SignIn({ onSignIn }: SignInProps) {
  const [role, setRole] = useState<Role | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!role) {
      setError("Choose Software Supervisor or CFO.");
      return;
    }
    if (!passwordMatches(role, password)) {
      setError("That password does not open this seat.");
      return;
    }
    onSignIn(role);
  }

  return (
    <div className="page">
      <header className="masthead">
        <div className="mast-inner signin-mast">
          <div className="brand">
            <div className="mark" aria-hidden="true">
              PA
            </div>
            <div>
              <h1>Pro Account</h1>
              <p>Working papers for one reporting period.</p>
            </div>
          </div>
        </div>
      </header>
      <main className="sheet">
        <form className="signin" onSubmit={submit}>
          <p className="kicker">Sign in</p>
          <h2>Choose a seat</h2>
          <p className="panel-lead">
            The Software Supervisor keeps the monthly software schedule. The CFO works the accounts.
          </p>
          <div className="seats" role="radiogroup" aria-label="Seat">
            {SEATS.map((seat) => (
              <label key={seat.id} className={role === seat.id ? "seat selected" : "seat"}>
                <input
                  type="radio"
                  name="seat"
                  value={seat.id}
                  checked={role === seat.id}
                  onChange={() => {
                    setRole(seat.id);
                    setError("");
                  }}
                />
                <strong>{seat.title}</strong>
                <span>{seat.detail}</span>
                <em>Password {seat.password}</em>
              </label>
            ))}
          </div>
          <label className="signin-password">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
            />
          </label>
          {error ? <p className="row-error">{error}</p> : null}
          <button type="submit" className="solid">
            Sign in
          </button>
        </form>
      </main>
    </div>
  );
}
