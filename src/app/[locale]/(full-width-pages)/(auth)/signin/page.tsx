import SignInForm from "@/components/auth/SignInForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Sign In | Arab Academy CMS Portal",
  description: "Sign in to the Arab Academy Content Management System. Authorized administrators only.",
};

export default function SignIn() {
  return <SignInForm />;
}
