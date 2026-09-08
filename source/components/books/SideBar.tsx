import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { BookFilterType, BookSortType } from "@/source/types/misc";
import { SimpleUser, TagType } from "@/source/types/states";
import toast from "react-hot-toast";
import { FaCircleDown, FaCircleUp } from "react-icons/fa6";
import { Dispatch, SetStateAction } from "react";
import MultiTextInputV2 from "../reusable/MultiTextInputV2";

interface SideBarProps {
  disabled: boolean;
  filter: BookFilterType;
  sort: BookSortType;
  author: SimpleUser | null;
  fetchViaFilter: (filter: BookFilterType) => void;
  fetchViaSort: (sort: BookSortType) => void;
  fetchViaTags: (tags: TagType[]) => void;

  tags: TagType[];
  setTags: Dispatch<SetStateAction<TagType[]>>;
}

type SortItem = {
  label: string;
  type: BookSortType["type"];
  defaultOrder: "asc" | "desc";
};

const sortItems: SortItem[] = [
  { label: "Title", type: "title", defaultOrder: "asc" },
  { label: "Price", type: "price", defaultOrder: "asc" },
  { label: "Recent", type: "epubUpdatedAt", defaultOrder: "desc" },
  { label: "Rating", type: "averageRating", defaultOrder: "desc" },
  { label: "Reviews", type: "numberOfReviews", defaultOrder: "desc" },
  { label: "Published", type: "createdAt", defaultOrder: "desc" },
  { label: "Availability", type: "availableCopies", defaultOrder: "desc" },
  { label: "Word Count", type: "wordCount", defaultOrder: "desc" },
];

const SideBar = (props: SideBarProps) => {
  const { disabled, filter, sort, author } = props;

  const filterItems: { label: string; value: BookFilterType }[] = [
    { label: "All Books", value: { type: null } },
    ...(author
      ? [
          {
            label: "Author: " + author.name,
            value: { type: "author", authorID: author._id } as BookFilterType,
          },
        ]
      : []),
    { label: "New Books", value: { type: "new-books" } },
    { label: "Ongoing Books", value: { type: "ongoing-books" } },
    { label: "Completed Books", value: { type: "completed-books" } },
  ];

  const filterIsActive = (value: BookFilterType) =>
    value.type === "author"
      ? filter.type === "author"
      : filter.type === value.type;

  return (
    <div className="block w-full h-full font-proxima max-slg:py-10 max-slg:px-8 max-slg:overflow-auto">
      <div className="flex items-baseline justify-between border-b border-white/10 pb-2 mb-4">
        <h3 className="font-bold text-lg">Tag</h3>
        {filter.type !== null && (
          <button
            disabled={disabled}
            onClick={() => props.fetchViaFilter({ type: null })}
            className="text-sm text-highlight hover:underline font-normal"
          >
            Clear filters
          </button>
        )}
      </div>
      <MultiTextInputV2
        value={props.tags.map((x) => ({ id: x.slug, text: x.title }))}
        onChange={(val) => {
          props.setTags(val.map((x) => ({ slug: x.id, title: x.text })));
          props.fetchViaTags(val.map((x) => ({ slug: x.id, title: x.text })));
        }}
        readonly={disabled}
        getValue={async (q) => {
          if (!q || q.trim().length < 1) return null;
          const res = await getApiJson(routes.tag.one(q));

          const id = res?.tag?.slug;
          const text = res?.tag?.title;

          if (typeof id !== "string" || typeof text !== "string") {
            toast.error("Failed to add.");
            return null;
          }
          return { id, text };
        }}
        searchValue={async (q) => {
          if (!q || q.trim().length < 1) return null;
          const res = await getApiJson(routes.tag.search(q));

          const tags = res?.tags;

          if (typeof tags !== "object" || !Array.isArray(tags)) {
            return null;
          }
          return tags.map((x) => ({
            id: x.slug || "untitled",
            text: x.title || "Untitled",
          }));
        }}
        placeholder="Tag"
        smallerPaddings
      />

      <h3 className="font-bold text-lg border-b border-white/10 pb-2 mb-4 mt-8">
        Filters
      </h3>
      <div className="flex flex-col gap-2 items-stretch">
        {filterItems.map((item) => (
          <button
            key={item.label}
            disabled={disabled}
            onClick={() => props.fetchViaFilter(item.value)}
            className={
              "px-4 py-2 rounded-lg text-left line-clamp-1 " +
              (filterIsActive(item.value)
                ? "bg-white text-black"
                : "bg-white/5 hover:bg-white/10 text-white")
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      <h3 className="font-bold text-lg border-b border-white/10 pb-2 mb-4 mt-8">
        Sort
      </h3>
      <div className="flex flex-col gap-2 items-stretch">
        {sortItems.map((item) => {
          const isActive = sort.type === item.type;
          const shownOrder = isActive ? sort.order : item.defaultOrder;
          const Arrow = shownOrder === "desc" ? FaCircleUp : FaCircleDown;
          return (
            <button
              key={item.type}
              disabled={disabled}
              aria-label={`Sort by ${item.label}, ${
                shownOrder === "asc" ? "ascending" : "descending"
              }`}
              className={
                "px-4 py-2 rounded-lg flex items-center justify-between gap-3 text-left " +
                (isActive
                  ? "bg-white text-black"
                  : "bg-white/5 hover:bg-white/10 text-white")
              }
              onClick={() => {
                props.fetchViaSort({
                  type: item.type,
                  order:
                    sort.type === item.type && sort.order === item.defaultOrder
                      ? item.defaultOrder === "asc"
                        ? "desc"
                        : "asc"
                      : item.defaultOrder,
                } as BookSortType);
              }}
            >
              <span className="line-clamp-1">{item.label}</span>
              <Arrow className="text-lg shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
export default SideBar;
