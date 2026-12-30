import { AuthGuard } from "@/components/guards/AuthGuard";
import { AccountDesignFrame, PageLoading, StorefrontShell } from "@brand-ui";

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <StorefrontShell>
      <AuthGuard
        requireAuth
        // The brand's loading state (Sapil: v9 pastel tiles, not Swiss Arabian's bottle mark).
        checking={<PageLoading labelKey="session" fill />}
        redirecting={<PageLoading labelKey="redirecting" fill />}
      >
        {/* Website → Page designs → Account: the brand's frame for the chosen design. */}
        <AccountDesignFrame>{children}</AccountDesignFrame>
      </AuthGuard>
    </StorefrontShell>
  );
}
