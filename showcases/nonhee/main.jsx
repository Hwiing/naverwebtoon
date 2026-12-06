import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Header } from "../native/nonhee/components/Header";
import { ReviewResult } from "../native/nonhee/components/Review";
import {
  reviewDraft,
  manuscriptImage,
} from "../native/nonhee/components/review-fixture";
import "../native/nonhee/styles.css";
import "../native/nonhee/mobile.css";
import "./screen.css";

function App() {
  const initial = reviewDraft.payload.source.final_transcription;
  const [transcript, setTranscript] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const draft = useMemo(
    () => ({
      ...reviewDraft,
      payload: {
        ...reviewDraft.payload,
        student_name: "예시 학생",
        source: {
          ...reviewDraft.payload.source,
          final_transcription: transcript,
        },
      },
    }),
    [transcript],
  );
  const document = useMemo(() => {
    const rules = [
      { before: "학교애", after: "학교에" },
      { before: "됬다", after: "됐다" },
      { before: "같이갔다", after: "같이 갔다" },
    ];
    const edits = [];
    for (const rule of rules) {
      let offset = transcript.indexOf(rule.before);
      while (offset !== -1) {
        edits.push({
          ...rule,
          start: Array.from(transcript.slice(0, offset)).length,
          end:
            Array.from(transcript.slice(0, offset)).length + rule.before.length,
        });
        offset = transcript.indexOf(rule.before, offset + rule.before.length);
      }
    }
    edits.sort((a, b) => a.start - b.start);
    let corrected = transcript;
    for (const edit of [...edits].reverse())
      corrected =
        Array.from(corrected).slice(0, edit.start).join("") +
        edit.after +
        Array.from(corrected).slice(edit.end).join("");
    return {
      id: "example-spelling",
      status: "ready",
      payload: { original_text: transcript, corrected_text: corrected, edits },
    };
  }, [transcript]);
  return (
    <>
      <Header
        signedIn
        students={[{ id: "example-1", display_name: "예시 학생", grade: 2 }]}
        selected="example-1"
        onSelect={() => {}}
      />
      <div className="nonhee-workspace">
        <div className="workspace-heading">
          <div>
            <span className="muted">원고 검토</span>
            <h1>사진 속 글씨를, 아이의 문장으로.</h1>
          </div>
          <span className="sample-indicator">예시 원고</span>
        </div>
        <div className="live-writing-layout">
          <aside className="original-photo">
            <div className="panel-header">
              <h2>원본 원고</h2>
              <span>1 / 1</span>
            </div>
            <img
              src={manuscriptImage}
              alt="학교에 간 하루를 적은 가상 학생의 원고"
            />
            <button
              className="button button--secondary"
              onClick={() => setEditing((value) => !value)}
            >
              {editing ? "전사 수정 닫기" : "전사문 수정"}
            </button>
            {editing && (
              <label className="transcript-editor">
                전사 전문
                <textarea
                  aria-label="전사 전문 수정"
                  value={transcript}
                  maxLength={800}
                  rows={7}
                  onChange={(event) => setTranscript(event.target.value)}
                />
              </label>
            )}
          </aside>
          <section className="review-paper">
            <ReviewResult
              draft={draft}
              imageUrl={manuscriptImage}
              unavailableFeatures
              spellingDocument={document}
            />
            <div className="service-review-actions">
              <button
                className="button button--secondary"
                onClick={() => {
                  setTranscript(initial);
                  setCopied(false);
                }}
              >
                예시 초기화
              </button>
              <button
                className="button button--primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      document.payload.corrected_text,
                    );
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
              >
                {copied ? "복사했어요" : "교정문 복사"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
