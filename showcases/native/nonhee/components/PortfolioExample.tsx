// Fictional content illustrates the exported photo-and-feedback layout, never a student's result.
const examples = [
  {
    title: '친구와 함께한 하루',
    date: '3월 12일',
    lines: ['친구와 놀이터에 갔다.', '같이 그네를 탔다.', '친구가 웃어서', '나도 기분이 좋았다.'],
    feedback:
      '친구와 함께한 일과 그때의 기분을 잘 담았어요. 어떤 놀이가 가장 재미있었는지 한 문장 더 적어볼까요?',
  },
  {
    title: '봄날의 산책',
    date: '4월 9일',
    lines: ['공원에 꽃이 피었다.', '바람이 불 때마다', '꽃잎이 살랑거렸다.', '봄이 와서 반가웠다.'],
    feedback:
      '꽃잎이 움직이는 모습을 구체적으로 표현했어요. 산책하며 들었던 소리도 떠올려 적어볼까요?',
  },
]

export function PortfolioExample() {
  return (
    <figure className="portfolio-example" aria-label="성장 포트폴리오 완성 예시">
      <div className="portfolio-example-label">
        <span>예시 화면</span>
        <p>가상 원고로 구성한 완성 예시예요.</p>
      </div>
      <div className="portfolio-example-sheet">
        <header className="portfolio-example-heading">
          <span className="portfolio-example-brand">논희</span>
          <div>
            <h3>성장 포트폴리오</h3>
            <p>예시 학생 · 초등 2학년 · 3월–4월</p>
          </div>
        </header>
        {examples.map((example, index) => (
          <article className="portfolio-example-work" key={example.title}>
            <header>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h4>{example.title}</h4>
              <time>{example.date}</time>
            </header>
            <div className="portfolio-example-content">
              <div className="portfolio-example-photo" aria-hidden="true">
                <div className="portfolio-example-manuscript">
                  {example.lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>
              <div className="portfolio-example-feedback">
                <h5>첨삭 내용</h5>
                <p>{example.feedback}</p>
              </div>
            </div>
          </article>
        ))}
        <div className="portfolio-example-footer">
          <span>원본과 첨삭을 함께 읽는 글쓰기 기록</span>
          <span>1 / 1</span>
        </div>
      </div>
      <figcaption>선택한 원고 사진과 피드백이 PDF에 담겨요.</figcaption>
    </figure>
  )
}
