import { RankingAtletasView } from "@/components/RankingAtletasView";

export default async function RankingPage({
  searchParams,
}: {
  searchParams: Promise<{ grupoId?: string }>;
}) {
  const { grupoId } = await searchParams;
  return <RankingAtletasView abaInicial="ranking" grupoIdInicial={grupoId} />;
}
