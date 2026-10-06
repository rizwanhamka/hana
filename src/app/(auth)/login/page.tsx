"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const loginSchema = z.object({
  email: z.string().email("Masukkan alamat email yang valid ya."),
  password: z.string().min(1, "Masukkan kata sandimu."),
});

function pesanError(status?: number, message?: string) {
  if (status === 400 || message?.toLowerCase().includes("invalid login")) {
    return "Email atau kata sandi salah. Coba periksa lagi ya.";
  }
  return "Tidak bisa masuk sekarang. Periksa koneksimu lalu coba lagi.";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({ email: flat.email?.[0], password: flat.password?.[0] });
      return;
    }
    setFieldErrors({});
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      setFormError(pesanError(error.status, error.message));
      setLoading(false);
      return;
    }

    router.push("/chat");
    router.refresh();
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface p-4">
      <Card className="w-full max-w-sm p-6">
        <div className="mb-5 text-center">
          <span aria-hidden className="text-5xl">
            🌸
          </span>
          <p className="h3 mt-2 text-ink">Halo, aku Hana!</p>
          <p className="b3 mt-1 text-ink-muted">Masuk dulu biar kita bisa ngobrol.</p>
        </div>

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="kamu@contoh.id"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
          />
          <Input
            label="Kata sandi"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
          />

          {formError && (
            <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 b3 text-ink">
              {formError}
            </p>
          )}

          <Button type="submit" size="lg" loading={loading} className="w-full">
            {loading ? "Sebentar ya…" : "Masuk"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
