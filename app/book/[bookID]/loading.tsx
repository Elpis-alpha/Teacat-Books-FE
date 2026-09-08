import { NormalPage } from "@/source/components/reusable/SimplePages";

const Bar = ({ className = "" }: { className?: string }) => (
  <div className={"skeleton rounded-md " + className} />
);

const ReviewItemSkeleton = () => (
  <div className="flex items-start flex-col sm:flex-row max-sm:gap-4">
    <div className="w-full sm:w-[300px] xl:w-[500px] flex items-center gap-x-5 pr-8">
      <div className="xl:w-[100px] h-[65px] w-[65px] xl:h-[100px] rounded-full skeleton shrink-0" />
      <div className="flex-1 w-full">
        <Bar className="h-5 xl:h-6 w-2/3" />
        <Bar className="h-5 xl:h-6 w-20 mt-2 rounded-lg" />
      </div>
    </div>
    <div className="flex-1 flex flex-col gap-2 xl:gap-3 w-full sm:pt-5 pb-5">
      <Bar className="h-6 w-32" />
      <Bar className="h-4 w-full" />
      <Bar className="h-4 w-11/12" />
      <Bar className="h-4 w-3/4" />
    </div>
  </div>
);

export default function Loading() {
  return (
    <NormalPage useStart>
      {/* Hero — mirrors BookPage's BigImage block */}
      <div className="min-h-[100vh] w-full flex items-center justify-center flex-col py-36 bg-sub-bg">
        <div className="px-6 md:px-10 xl:px-16 w-full">
          <div className="max-w-[1640px] mx-auto flex items-start justify-center flex-col slg:flex-row gap-15 lg:gap-[46px]">
            <div className="w-[250px] h-[400px] sm:w-[350px] sm:h-[560px] 2xl:w-[500px] 2xl:h-[800px] mx-auto skeleton rounded-md shrink-0" />
            <div className="flex-1 w-full flex flex-col gap-4 2xl:gap-5 slg:py-10">
              <Bar className="h-10 2xl:h-16 w-3/4" />
              <Bar className="h-6 2xl:h-9 w-48" />
              <Bar className="h-6 2xl:h-8 w-40" />
              <Bar className="h-7 w-20" />
              <div className="flex flex-wrap gap-2">
                <Bar className="h-7 w-16" />
                <Bar className="h-7 w-20" />
                <Bar className="h-7 w-14" />
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <Bar className="h-4 w-full" />
                <Bar className="h-4 w-full" />
                <Bar className="h-4 w-5/6" />
                <Bar className="h-4 w-2/3" />
              </div>
              <div className="flex gap-3 flex-wrap pt-2">
                <Bar className="h-10 w-28 2xl:rounded-xl" />
                <Bar className="h-10 w-28 2xl:rounded-xl" />
                <Bar className="h-10 w-32 2xl:rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews — mirrors ReviewsContainer */}
      <div className="py-[120px] w-full px-6 md:px-10 xl:px-16">
        <div className="max-w-[1640px] mx-auto">
          <div className="flex items-start flex-col sm:flex-row max-sm:gap-10">
            <div className="w-full sm:w-[300px] xl:w-[500px]">
              <Bar className="h-12 w-24" />
              <Bar className="h-6 w-36 mt-5" />
              <Bar className="h-5 w-24 mt-3" />
            </div>
            <div className="flex-1 flex flex-col gap-2 xl:gap-1 w-full">
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="flex items-center gap-5 xl:gap-8 py-1">
                  <Bar className="h-4 w-3" />
                  <div className="w-full bg-white/10 h-2 xl:h-3 rounded-full skeleton" />
                </div>
              ))}
            </div>
          </div>
          <div className="w-full flex flex-col gap-4 sm:gap-6 mt-10 sm:mt-20">
            <ReviewItemSkeleton />
            <ReviewItemSkeleton />
            <ReviewItemSkeleton />
          </div>
        </div>
      </div>
    </NormalPage>
  );
}
