
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    contactNo: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    if (form.password !== form.confirmPassword) {
      setMessage("Passwords do not match!");
      return;
    }

    if (form.password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          contactNo: form.contactNo,
          email: form.email,
          password: form.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Registration failed");
        return;
      }

      setMessage("Registration successful!");
      setTimeout(() => router.push("/login"), 1000);

    } catch {
      setMessage("Something went wrong!");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-card">
      <h1>Create Account</h1>
      <p>Register to continue</p>

      <form onSubmit={handleRegister}>
        <input
          placeholder="Full Name"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <input
          type="tel"
          placeholder="Contact Number"
          pattern="[+0-9][0-9 ()-]{5,23}"
          required
          value={form.contactNo}
          onChange={(e) => setForm({ ...form, contactNo: e.target.value })}
        />

        <input
          type="email"
          autoComplete="email"
          placeholder="Email Address"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        <input
          type="password"
          autoComplete="new-password"
          placeholder="Password"
          required
          value={form.password}
          minLength={8}
          maxLength={72}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        <input
          type="password"
          autoComplete="new-password"
          placeholder="Confirm Password"
          required
          value={form.confirmPassword}
          minLength={8}
          maxLength={72}
          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Registering..." : "Register"}
        </button>
      </form>

      {message && <p className="auth-message" role="status">{message}</p>}

      <p>
        Already have an account? <Link href="/login">Login</Link>
      </p>
    </main>
  );
}
