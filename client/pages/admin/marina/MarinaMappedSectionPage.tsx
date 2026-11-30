import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { AdminMarinaListSkeleton } from "@/components/admin/AdminSkeletons";
import {
  PricingConfigModalContent,
  SectionModalContent,
  ServicePricingModalContent,
  type MarinaModalSection,
} from "@/pages/admin/Marinas";
import { usePortalMarinaManagement } from "@/hooks/usePortalMarinaManagement";
import { useAppLocale } from "@/i18n/useAppLocale";
import { Building2 } from "lucide-react";

interface MarinaMappedSectionPageProps {
  section: MarinaModalSection;
  titleKey: string;
  descriptionKey: string;
}

export default function MarinaMappedSectionPage({
  section,
  titleKey,
  descriptionKey,
}: MarinaMappedSectionPageProps) {
  const { t } = useAppLocale();
  const { portalMarina, marina, isLoading, saving, error, refresh } =
    usePortalMarinaManagement();

  return (
    <AdminLayout>
      <div className="space-y-4">
        <AdminPageHeader
          title={t(titleKey)}
          description={t(descriptionKey)}
          icon={Building2}
        />
        <AdminErrorMessage error={error} />

        {!portalMarina ? (
          <AdminSectionCard>
            <p className="text-sm text-muted-foreground">
              {t("admin.nav.myMarina.selectMarinaFirst")}
            </p>
          </AdminSectionCard>
        ) : isLoading && !marina ? (
          <AdminMarinaListSkeleton />
        ) : !marina ? (
          <AdminSectionCard>
            <p className="text-sm text-muted-foreground">
              {t("admin.nav.myMarina.marinaNotInManagement", {
                name: portalMarina.name,
              })}
            </p>
          </AdminSectionCard>
        ) : (
          <AdminSectionCard
            title={portalMarina.name}
            description={t(descriptionKey)}
          >
            {section === "pricing-config" ? (
              <PricingConfigModalContent
                marinaId={marina.id}
                onClose={() => undefined}
                onRefresh={refresh}
                embedded
              />
            ) : section === "service-pricing" ? (
              <ServicePricingModalContent
                marinaId={marina.id}
                saving={saving}
                onClose={() => undefined}
                onRefresh={refresh}
                embedded
              />
            ) : (
              <SectionModalContent
                section={section}
                marina={marina}
                saving={saving}
                onClose={() => undefined}
                onRefresh={refresh}
                embedded
              />
            )}
          </AdminSectionCard>
        )}
      </div>
    </AdminLayout>
  );
}
