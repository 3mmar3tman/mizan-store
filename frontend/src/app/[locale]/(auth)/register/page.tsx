import { getTranslations } from "next-intl/server";
import RegisterClient from "./RegisterClient";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "RegisterPage",
  });

  return {
    title: t("metaTitle"),
  };
}

export default function RegisterPage() {
  return <RegisterClient />;
}
