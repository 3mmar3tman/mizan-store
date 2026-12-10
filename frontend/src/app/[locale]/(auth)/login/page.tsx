import { getTranslations } from "next-intl/server";
import LoginClient from "./LoginClient";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "LoginPage",
  });

  return {
    title: t("metaTitle"),
  };
}

export default function LoginPage() {
  return <LoginClient />;
}
