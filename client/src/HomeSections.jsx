import React, { useEffect, useRef, useState } from "react";

const Heading = ({ label, title, description }) => (
    <div className="hs-heading">
        <small>{label}</small>
        <h2>
            {title}
            <span>.</span>
        </h2>
        <p>{description}</p>
    </div>
);
const openCourse = (id) => {
    location.hash = "course/" + id;
    window.scrollTo(0, 0);
};
const time = (seconds) =>
    `${Math.floor(seconds / 60)}분 ${Math.floor(seconds % 60)}초`;

export function ResumeLearning({ me, api }) {
    const [items, setItems] = useState([]);
    const [error, setError] = useState(false);
    useEffect(() => {
        let active = true;
        setItems([]);
        setError(false);
        if (me?.role === "student")
            api("/learning/resume")
                .then((data) => {
                    if (active) setItems(data);
                })
                .catch(() => {
                    if (active) setError(true);
                });
        return () => {
            active = false;
        };
    }, [me?.id, me?.role]);
    if (me?.role !== "student") return null;
    return (
        <section className="hs-resume">
            <div>
                <small>YOUR CLASSROOM</small>
                <h2>이어서 학습하기.</h2>
                <p>{me.name}님, 오늘도 한 걸음 더 성장해 보세요.</p>
            </div>
            <div className="hs-resume-list">
                {error ? (
                    <p>학습 기록을 불러오지 못했습니다.</p>
                ) : items.length ? (
                    items.map((l) => (
                        <a key={l.id} href={"#lesson/" + l.id}>
                            <span>
                                <b>{l.course_title}</b>
                                <small>
                                    {l.title} · {time(Number(l.seconds))}부터
                                    이어보기
                                </small>
                            </span>
                            <span>▷</span>
                        </a>
                    ))
                ) : (
                    <p>
                        아직 저장된 시청 기록이 없습니다. 강의를 시작해 보세요.
                    </p>
                )}
                <a href="#mine">내 강의 보기 ↗</a>
            </div>
        </section>
    );
}

export default function HomeSections({ courses, me, api }) {
    const [paths, setPaths] = useState([]);
    const [roadmapError, setRoadmapError] = useState(false);
    useEffect(() => {
        let active = true;
        api("/roadmaps")
            .then((x) => {
                if (active) setPaths(x);
            })
            .catch(() => {
                if (active) setRoadmapError(true);
            });
        return () => {
            active = false;
        };
    }, []);
    const [selected, setSelected] = useState(null);
    const rail = useRef(null);
    const newest = [...courses]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 8);
    const popular = [...courses]
        .filter((c) => Number(c.students) > 0)
        .sort(
            (a, b) =>
                Number(b.students) - Number(a.students) ||
                Number(b.rating) - Number(a.rating) ||
                Number(b.id) - Number(a.id),
        )
        .slice(0, 5);
    const related =
        selected === null
            ? []
            : courses.filter((c) =>
                  paths[selected].categories.includes(c.category),
              );
    return (
        <div className="home-sections">
            <section id="roadmaps" className="hs-section">
                <Heading
                    label="FIND YOUR DIRECTION / 02"
                    title="Your learning path"
                    description="무엇부터 배워야 할지 고민이라면, 분야별 학습 방향을 찾아보세요."
                />
                {roadmapError && <p>로드맵을 불러오지 못했습니다.</p>}
                <div className="hs-roadmaps">
                    {paths.map((p, i) => (
                        <button
                            key={p.id}
                            className={"hs-roadmap hs-tone-" + (i % 4)}
                            aria-expanded={selected === i}
                            onClick={() =>
                                setSelected(selected === i ? null : i)
                            }
                        >
                            <small>
                                ROADMAP / {String(i + 1).padStart(2, "0")}
                            </small>
                            <strong aria-hidden="true">{p.icon}</strong>
                            <h3>{p.title}</h3>
                            <p>{p.steps.join(" → ")}</p>
                            <span>
                                관련 강의{" "}
                                {selected === i ? "접기 ↑" : "살펴보기 ↗"}
                            </span>
                        </button>
                    ))}
                </div>
                {selected !== null && (
                    <div className="hs-related">
                        <h3>{paths[selected].title} 관련 강의</h3>
                        {related.length ? (
                            related.map((c) => (
                                <button
                                    key={c.id}
                                    onClick={() => openCourse(c.id)}
                                >
                                    {c.title} ↗
                                </button>
                            ))
                        ) : (
                            <p>아직 등록된 관련 강의가 없습니다.</p>
                        )}
                    </div>
                )}
            </section>
            <section className="hs-section hs-discovery">
                <div>
                    <Heading
                        label="TRENDING NOW / 03"
                        title="Most popular"
                        description="수강 신청자 수 기준 인기 강의 TOP 5"
                    />
                    <div className="hs-ranking">
                        {popular.length ? (
                            popular.map((c, i) => (
                                <button
                                    key={c.id}
                                    onClick={() => openCourse(c.id)}
                                >
                                    <strong>0{i + 1}</strong>
                                    <span>
                                        <b>{c.title}</b>
                                        <small>
                                            {c.category} · 수강생 {c.students}명
                                        </small>
                                    </span>
                                    <span>↗</span>
                                </button>
                            ))
                        ) : (
                            <p>아직 수강 신청 기록이 없습니다.</p>
                        )}
                    </div>
                </div>
                <div>
                    <Heading
                        label="FRESH CONTENT / 04"
                        title="New arrivals"
                        description="최근 등록된 강의를 만나보세요."
                    />
                    <div className="hs-rail-controls">
                        <button
                            aria-label="이전 신규 강의"
                            onClick={() =>
                                rail.current?.scrollBy({
                                    left: -280,
                                    behavior: "smooth",
                                })
                            }
                        >
                            ←
                        </button>
                        <button
                            aria-label="다음 신규 강의"
                            onClick={() =>
                                rail.current?.scrollBy({
                                    left: 280,
                                    behavior: "smooth",
                                })
                            }
                        >
                            →
                        </button>
                    </div>
                    <div className="hs-rail" ref={rail}>
                        {newest.map((c, i) => (
                            <button
                                className="course hs-new"
                                key={c.id}
                                onClick={() => openCourse(c.id)}
                            >
                                <div className={"cover tone" + (i % 4)}>
                                    <small>CODE STACK / {c.category}</small>
                                    <strong>
                                        {["{ }", "</>", "01", "λ"][i % 4]}
                                    </strong>
                                    <small>NEW ARRIVAL</small>
                                </div>
                                <h3>{c.title}</h3>
                                <p>{c.teacher}</p>
                            </button>
                        ))}
                        {!newest.length && <p>등록된 강의가 없습니다.</p>}
                    </div>
                </div>
            </section>
            <section className="hs-cta">
                <div>
                    <small>YOUR NEXT CHAPTER / CODE STACK</small>
                    <h2>Learn. Build. Repeat.</h2>
                    <p>한 줄의 코드에서 시작하는 새로운 미래.</p>
                    <a href={me ? "#mine" : "#register"}>
                        {me ? "내 학습 공간" : "지금 시작하기"} ↗
                    </a>
                </div>
                <span aria-hidden="true">↗</span>
            </section>
        </div>
    );
}
