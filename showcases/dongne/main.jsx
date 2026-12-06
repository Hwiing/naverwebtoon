import { useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import ExperienceChatPanel from "../native/dongne/features/experiences/ExperienceChatPanel";
import { ExperienceCards } from "../native/dongne/features/experiences/ExperienceContent";
import {
  experiences,
  interpretSearch,
  searchExperiences,
} from "../../src/lib/search";
import "../native/dongne/features/experiences/experience.css";
import "./screen.css";

const base = import.meta.env.BASE_URL;
function catalogRow(item) {
  return {
    ...item,
    isExample: true,
    section: item.mode === "online" ? "online" : "nearby",
    category: item.activity === "코딩" ? "education" : "fitness",
    locationMode: item.mode,
    summary: `${item.activity}를 처음 접하는 분을 위한 체험 프로그램`,
    description: `${item.title}. 체험 화면을 위한 예시 프로그램입니다.`,
    provider: { name: item.title.split(" ")[0], verified: true },
    images: [],
    locations:
      item.mode === "online"
        ? []
        : [
            {
              id: `${item.id}-place`,
              region: item.region,
              address: item.region,
            },
          ],
    online: item.mode === "online" ? { url: "" } : null,
    cost: {
      type: item.cost ? "paid" : "free",
      price: item.cost,
      additional: 0,
      materials: 0,
      reservation: 0,
      deposit: 0,
      shipping: 0,
      returnShipping: 0,
    },
    conditions: {
      cardRequired: item.card,
      autoRenewal: false,
      reviewRequired: false,
      membership: false,
      reservationRequired: false,
      audience: item.child ? ["child"] : ["adult"],
      eligibleRegions: [],
    },
    conditionEvidence: [],
    sources: [],
    schedules: [],
    verification: {
      lastVerifiedAt: "2026-12-01T00:00:00Z",
      nextCheckAt: "2030-12-01T00:00:00Z",
    },
    publicationStatus: "published",
  };
}

let updateResults = () => {};
window.fetch = async (resource, options = {}) => {
  const url = String(resource);
  if (url.includes("/api/experience-assistant")) {
    const body = JSON.parse(options.body || "{}");
    const previous = body.context || {};
    const parsed = interpretSearch(
      String(body.message || "").replaceAll("분당", "성남"),
      previous,
    );
    const rows = parsed.error ? [] : searchExperiences(parsed.constraints);
    if (!parsed.error) updateResults(rows);
    return Response.json({
      message:
        parsed.error ||
        (rows.length
          ? `조건에 맞는 체험 ${rows.length}개를 찾았어요.`
          : "지금 조건에 맞는 예시 체험이 없어요. 지역이나 활동 조건을 바꿔볼까요?"),
      filters: parsed.constraints,
      experiences: rows.map(catalogRow),
      conversation: { search: parsed.constraints },
      answer: {
        actions: [],
        cards: rows.map((item) => ({
          experienceId: item.id,
          facts: [
            {
              field: "cardRequired",
              status: "answered",
              resolution: "known",
              value: item.card,
              text: `카드 등록 ${item.card ? "필요" : "없음"}`,
            },
            {
              field: "autoRenewal",
              status: "answered",
              resolution: "known",
              value: false,
              text: "자동결제 없음",
            },
          ],
        })),
      },
    });
  }
  // The portfolio's demo stays entirely in the browser, including analytics calls.
  return Response.json({ items: [], success: true });
};

function App() {
  const [rows, setRows] = useState(
    experiences.filter((item) => item.region.includes("서울")).slice(0, 4),
  );
  const [region, setRegion] = useState("서울");
  const [chat, setChat] = useState(true);
  const [selected, setSelected] = useState("");
  updateResults = setRows;
  const chooseRegion = (value) => {
    setRegion(value);
    setRows(
      experiences.filter(
        (item) => value === "전체" || item.region.includes(value),
      ),
    );
  };
  const selectedItem = experiences.find((item) => item.id === selected);
  return (
    <div className="experience-page service-preview">
      <header className="experience-header">
        <a
          className="brand-lockup"
          onClick={(event) => {
            event.preventDefault();
            setSelected("");
          }}
          href="#"
        >
          <span className="brand-symbol-wrap">
            <img
              className="brand-symbol"
              src={`${base}service-assets/dongne/new_logo2.webp`}
              alt=""
            />
          </span>
          <strong>동네클라우드</strong>
        </a>
        <div className="header-search-group">
          <div className="header-search">
            <input
              aria-label="지역으로 체험 찾기"
              value={region === "전체" ? "" : region}
              onChange={(event) => chooseRegion(event.target.value || "전체")}
              placeholder="지역으로 체험 찾기"
            />
            <span>⌕</span>
          </div>
        </div>
        <div className="header-actions">
          <button onClick={() => setChat((value) => !value)}>
            AI로 찾아보기
          </button>
        </div>
      </header>
      <nav className="service-categories" aria-label="체험 카테고리">
        {["주변 체험", "공공 프로그램", "제품 체험", "온라인 체험"].map(
          (label, index) => (
            <button
              key={label}
              className={index === 0 ? "active" : ""}
              onClick={() =>
                setRows(
                  index === 3
                    ? experiences.filter((item) => item.mode === "online")
                    : index === 1
                      ? experiences.filter((item) => item.child)
                      : experiences.filter((item) => item.mode === "offline"),
                )
              }
            >
              {label}
            </button>
          ),
        )}
        <span>예시 데이터</span>
      </nav>
      <div className={`discovery-workspace ${chat ? "with-assistant" : ""}`}>
        <section className="catalog-pane">
          <div className="catalog-title">
            <h1>새로운 경험을 만나요</h1>
            <p>내 주변의 다양한 무료체험</p>
          </div>
          <div className="service-region-tabs">
            {["전체", "서울", "부산", "경기"].map((value) => (
              <button
                key={value}
                className={region === value ? "active" : ""}
                onClick={() => chooseRegion(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <div className="catalog-count">
            체험 <b>{rows.length}</b>개
          </div>
          <ExperienceCards
            rows={rows.map(catalogRow)}
            preview
            onSelect={(id) => setSelected(id)}
          />
          {!rows.length && (
            <p className="catalog-empty">조건에 맞는 체험이 없습니다.</p>
          )}
        </section>
        <section className="map-pane" aria-label="예시 체험 위치">
          <div className="map-grid"></div>
          <div className="map-river"></div>
          <span className="map-label label-a">서울숲</span>
          <span className="map-label label-b">성수</span>
          <span className="map-label label-c">강남</span>
          <span className="map-label label-d">마포</span>
          {rows
            .filter((item) => item.mode !== "online")
            .map((item, index) => (
              <button
                key={item.id}
                className={`map-pin pin-${index % 5}`}
                onClick={() => setSelected(item.id)}
              >
                {item.cost ? "체험" : "무료"}
                <span>{item.activity}</span>
              </button>
            ))}
          <span className="map-note">체험 위치 예시</span>
          {selectedItem && (
            <div className="map-selection">
              <button
                aria-label="선택한 체험 닫기"
                onClick={() => setSelected("")}
              >
                ×
              </button>
              <strong>{selectedItem.title}</strong>
              <p>
                {selectedItem.region} ·{" "}
                {selectedItem.cost
                  ? `${selectedItem.cost.toLocaleString()}원`
                  : "무료"}{" "}
                · {selectedItem.weekend ? "주말 가능" : "평일"}
              </p>
              <p>
                {selectedItem.card ? "카드 등록 필요" : "카드 등록 없음"} ·{" "}
                {selectedItem.indoor ? "실내" : "야외"}
              </p>
            </div>
          )}
        </section>
        {chat && (
          <ExperienceChatPanel
            isOpen={chat}
            onClose={() => setChat(false)}
            selectedExperienceId={selected || undefined}
          />
        )}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <MemoryRouter>
    <App />
  </MemoryRouter>,
);
