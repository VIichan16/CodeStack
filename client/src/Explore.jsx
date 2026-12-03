import React, { useState, useEffect } from "react";
const slides = [
    [
        "01 / START LEARNING",
        "배움의 시작,\n가능성의 확장.",
        "한 줄의 코드에서 시작하는 새로운 미래.",
        "{ }",
    ],
    [
        "02 / BUILD YOUR SKILLS",
        "오늘의 배움이\n내일의 실력이 됩니다.",
        "다양한 강의를 탐색하고 나만의 학습을 시작하세요.",
        "</>",
    ],
    [
        "03 / YOUR NEXT STEP",
        "당신의 속도로,\n더 멀리.",
        "동영상과 학습 자료로 차근차근 성장하세요.",
        "↗",
    ],
];
export default function Explore({
    categories,
    category,
    onCategory,
    onSearch,
}) {
    const [slide, setSlide] = useState(0),
        [query, setQuery] = useState("");

    const [isPaused, setIsPaused] = useState(false);

    useEffect(() => {
        if (isPaused) return;

        const timer = setInterval(() => {
            setSlide((prev) => (prev + 1) % slides.length);
        }, 3500);

        return () => clearInterval(timer);
    }, [isPaused, slide]);

    const move = (d) =>
        setSlide((s) => (s + d + slides.length) % slides.length);
    const jump = () =>
        document
            .getElementById("catalog")
            ?.scrollIntoView({ behavior: "smooth" });
    return (
        <section className="explore-top">
            <div
                className="explore-banner"
                data-tone={slide}
                aria-roledescription="슬라이드 배너"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
            >
                <div className="banner-copy" key={slide}>
                    <small>{slides[slide][0]}</small>
                    <h1>{slides[slide][1]}</h1>
                    <p>{slides[slide][2]}</p>
                    <button onClick={jump}>강의 둘러보기 ↗</button>
                </div>
                <div className="banner-art" aria-hidden="true">
                    <svg
                        className="banner-symbol"
                        viewBox="0 0 100 100"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="10"
                        strokeLinecap="square"
                        strokeLinejoin="round"
                    >
                        {slide === 0 ? (
                            <>
                                <path d="M39 10 H32 Q24 10 24 22 V35 Q24 50 10 50 Q24 50 24 65 V78 Q24 90 32 90 H39" />
                                <path d="M61 10 H68 Q76 10 76 22 V35 Q76 50 90 50 Q76 50 76 65 V78 Q76 90 68 90 H61" />
                            </>
                        ) : slide === 1 ? (
                            <>
                                <path d="M24 29 L8 50 L24 71 M76 29 L92 50 L76 71 M61 12 L39 88" />
                            </>
                        ) : (
                            <path
                                d="M20 80 L80 20 M32 20 H80 V68"
                                strokeWidth="9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        )}
                    </svg>
                    <i>CODE STACK / LEARNING SERIES</i>
                </div>
            </div>
            <div className="banner-controls">
                <span>0{slide + 1} / 03</span>
                <div className="banner-dots">
                    {slides.map((s, i) => (
                        <button
                            key={i}
                            aria-label={`${i + 1}번 배너`}
                            aria-pressed={slide === i}
                            onClick={() => setSlide(i)}
                        />
                    ))}
                </div>
                <button aria-label="이전 배너" onClick={() => move(-1)}>
                    ←
                </button>
                <button aria-label="다음 배너" onClick={() => move(1)}>
                    →
                </button>
            </div>
            <form
                className="explore-search"
                onSubmit={(e) => {
                    e.preventDefault();
                    onSearch(query);
                    jump();
                }}
            >
                <input
                    aria-label="강의 검색"
                    placeholder="어떤 지식을 배우고 싶으신가요?"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
                <button className="dark">검색 ↗</button>
            </form>
            <div className="category-strip">
                <button
                    className={category === "" ? "selected" : ""}
                    onClick={() => onCategory("")}
                >
                    ▦ 전체 강의
                </button>
                {categories.map((c) => (
                    <button
                        key={c}
                        className={category === c ? "selected" : ""}
                        onClick={() => onCategory(c)}
                    >
                        {c}
                    </button>
                ))}
            </div>
        </section>
    );
}
