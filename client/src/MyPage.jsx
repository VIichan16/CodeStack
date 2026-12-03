import { StudyPanel } from "./LearningExtras.jsx";
import React, { useEffect, useState } from "react";
import "./mypage.css";
const menus = [
    "학습 현황",
    "개인정보 수정",
    "비밀번호 변경",
    "내 강의",
    "리뷰 관리",
    "내 질문",
    "찜한 강의",
    "학습 통계",
];
export default function MyPage({ api, onProfile, onLogout }) {
    const [tab, T] = useState(0),
        [data, D] = useState(null),
        [error, E] = useState(""),
        [notice, N] = useState(""),
        [busy, B] = useState(false),
        [edit, X] = useState(null);
    const load = async () => D(await api("/account"));
    useEffect(() => {
        let active = true;
        api("/account")
            .then((v) => {
                if (active) D(v);
            })
            .catch((e) => {
                if (active) E(e.message);
            });
        return () => {
            active = false;
        };
    }, []);
    const act = async (fn) => {
        B(true);
        E("");
        N("");
        try {
            await fn();
        } catch (e) {
            E(e.message);
        } finally {
            B(false);
        }
    };
    const form = (fn) => (e) => {
        e.preventDefault();
        const el = e.currentTarget;
        const values = Object.fromEntries(new FormData(el));
        act(() => fn(values, el));
    };
    if (!data)
        return (
            <main className="mp-shell">
                <p>{error || "학습 공간을 불러오는 중입니다."}</p>
                {error && <a href="#login">로그인 ↗</a>}
            </main>
        );
    const { profile, courses, reviews, questions, progress } = data;
    const empty = (text) => <div className="mp-empty">{text}</div>;
    const resume = () =>
        progress.length ? (
            <div className="mp-list">
                {progress.map((p) => (
                    <a className="mp-item" key={p.id} href={"#lesson/" + p.id}>
                        <div>
                            <small>{p.course_title}</small>
                            <strong>{p.title}</strong>
                            <span>
                                저장된 위치 {Math.floor(p.seconds / 60)}분{" "}
                                {Math.floor(p.seconds % 60)}초
                            </span>
                        </div>
                        <b>이어서 학습 ↗</b>
                    </a>
                ))}
            </div>
        ) : (
            empty("저장된 영상 시청 기록이 없습니다.")
        );
    return (
        <main className="mp-shell">
            <div className="mp-heading">
                <small>CODE STACK / PERSONAL SPACE</small>
                <h1>
                    My page<span>.</span>
                </h1>
                <p>나의 학습과 계정을 한곳에서 관리하세요.</p>
            </div>
            <div className="mp-layout">
                <aside className="mp-side">
                    <div className="mp-identity">
                        <div className="mp-avatar">
                            {profile.name?.slice(0, 1) || "C"}
                        </div>
                        <strong>{profile.name}</strong>
                        <small>{profile.email}</small>
                    </div>
                    <nav aria-label="마이페이지 메뉴">
                        {menus.map((m, i) => (
                            <button
                                key={m}
                                disabled={busy}
                                className={tab === i ? "active" : ""}
                                onClick={() => {
                                    T(i);
                                    X(null);
                                    E("");
                                    N("");
                                }}
                            >
                                {m}
                                <span>↗</span>
                            </button>
                        ))}
                    </nav>
                </aside>
                <section className="mp-content">
                    <h2>{menus[tab]}</h2>
                    {error && (
                        <p role="alert" className="mp-error">
                            {error}
                        </p>
                    )}
                    {notice && (
                        <p role="status" className="mp-notice">
                            {notice}
                        </p>
                    )}
                    {tab === 0 && (
                        <>
                            <div className="mp-welcome">
                                <small>YOUR LEARNING JOURNEY</small>
                                <h2>{profile.name}님, 오늘도 한 걸음.</h2>
                                <p>배움의 기록을 쌓아보세요.</p>
                                <a href="#courses">새 강의 탐색 ↗</a>
                            </div>
                            <div className="mp-stats">
                                {[
                                    [courses.length, "수강 강의", 3],
                                    [reviews.length, "작성 리뷰", 4],
                                    [questions.length, "작성 질문", 5],
                                    [
                                        questions.filter((q) =>
                                            q.answer?.trim(),
                                        ).length,
                                        "답변 완료",
                                        5,
                                    ],
                                ].map(([n, label, i]) => (
                                    <button key={label} onClick={() => T(i)}>
                                        <small>{label}</small>
                                        <strong>{n}</strong>
                                    </button>
                                ))}
                            </div>
                            <StudyPanel api={api} />
                            <h3>이어서 학습하기</h3>
                            {resume()}
                        </>
                    )}
                    {tab === 6 && <StudyPanel api={api} favorites />}
                    {tab === 7 && <StudyPanel api={api} />}
                    {tab === 1 && (
                        <form
                            key={profile.email + profile.name}
                            className="mp-form"
                            onSubmit={form(async (v, el) => {
                                await api("/account/profile", "PUT", v);
                                await load();
                                await onProfile();
                                el.reset();
                                N("개인정보가 저장되었습니다.");
                            })}
                        >
                            <label>
                                이름
                                <input
                                    name="name"
                                    defaultValue={profile.name}
                                    required
                                    maxLength={100}
                                />
                            </label>
                            <label>
                                이메일
                                <input
                                    name="email"
                                    type="email"
                                    defaultValue={profile.email}
                                    required
                                    maxLength={255}
                                />
                            </label>
                            <label>
                                전화번호
                                <input
                                    name="phone"
                                    type="tel"
                                    defaultValue={profile.phone || ""}
                                    placeholder="01012345678"
                                />
                            </label>
                            <label>
                                현재 비밀번호
                                <input
                                    name="currentPassword"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                />
                            </label>
                            <button className="mp-primary" disabled={busy}>
                                변경사항 저장 ↗
                            </button>
                        </form>
                    )}
                    {tab === 2 && (
                        <form
                            className="mp-form"
                            onSubmit={form(async (v) => {
                                await api("/account/password", "PUT", v);
                                alert(
                                    "비밀번호가 변경되었습니다. 다시 로그인하세요.",
                                );
                                onLogout();
                            })}
                        >
                            <p>
                                영문, 숫자, 특수문자를 포함하여 8자 이상
                                입력하세요. 변경 후 다시 로그인해야 합니다.
                            </p>
                            {[
                                ["currentPassword", "현재 비밀번호"],
                                ["password", "새 비밀번호"],
                                ["passwordConfirm", "새 비밀번호 확인"],
                            ].map(([n, l]) => (
                                <label key={n}>
                                    {l}
                                    <input
                                        name={n}
                                        type="password"
                                        autoComplete={
                                            n === "currentPassword"
                                                ? "current-password"
                                                : "new-password"
                                        }
                                        required
                                        minLength={
                                            n === "currentPassword" ? 1 : 8
                                        }
                                        maxLength={128}
                                    />
                                </label>
                            ))}
                            <button className="mp-primary" disabled={busy}>
                                비밀번호 변경 ↗
                            </button>
                        </form>
                    )}
                    {tab === 3 && (
                        <>
                            {courses.length ? (
                                <div className="mp-list">
                                    {courses.map((c) => (
                                        <a
                                            className="mp-item"
                                            href={"#course/" + c.id}
                                            key={c.id}
                                        >
                                            <div>
                                                <small>{c.category}</small>
                                                <strong>{c.title}</strong>
                                                <span>{c.teacher}</span>
                                            </div>
                                            <b>강의 보기 ↗</b>
                                        </a>
                                    ))}
                                </div>
                            ) : (
                                empty("수강 신청한 강의가 없습니다.")
                            )}
                            <h3>이어서 학습하기</h3>
                            {resume()}
                        </>
                    )}
                    {tab === 4 &&
                        (reviews.length ? (
                            <div className="mp-list">
                                {reviews.map((r) => (
                                    <article className="mp-review" key={r.cid}>
                                        <a href={"#course/" + r.cid}>
                                            <strong>{r.title} ↗</strong>
                                        </a>
                                        {edit === r.cid ? (
                                            <form
                                                className="mp-form"
                                                onSubmit={form(async (v) => {
                                                    await api(
                                                        "/account/reviews/" +
                                                            r.cid,
                                                        "PUT",
                                                        v,
                                                    );
                                                    await load();
                                                    X(null);
                                                    N("리뷰가 수정되었습니다.");
                                                })}
                                            >
                                                <label>
                                                    평점
                                                    <select
                                                        name="score"
                                                        defaultValue={r.score}
                                                    >
                                                        {[1, 2, 3, 4, 5].map(
                                                            (n) => (
                                                                <option
                                                                    key={n}
                                                                    value={n}
                                                                >
                                                                    {n}점
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                </label>
                                                <label>
                                                    리뷰
                                                    <textarea
                                                        name="body"
                                                        defaultValue={r.body}
                                                        required
                                                        maxLength={5000}
                                                    />
                                                </label>
                                                <div className="mp-actions">
                                                    <button
                                                        className="mp-primary"
                                                        disabled={busy}
                                                    >
                                                        저장
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => X(null)}
                                                    >
                                                        취소
                                                    </button>
                                                </div>
                                            </form>
                                        ) : (
                                            <>
                                                <div className="mp-stars">
                                                    {"★".repeat(r.score)}
                                                    {"☆".repeat(5 - r.score)}
                                                </div>
                                                <p>{r.body}</p>
                                                <div className="mp-actions">
                                                    <button
                                                        disabled={busy}
                                                        onClick={() => X(r.cid)}
                                                    >
                                                        수정
                                                    </button>
                                                    <button
                                                        className="mp-danger"
                                                        disabled={busy}
                                                        onClick={() => {
                                                            if (
                                                                confirm(
                                                                    "이 리뷰를 삭제할까요?",
                                                                )
                                                            )
                                                                act(
                                                                    async () => {
                                                                        await api(
                                                                            "/account/reviews/" +
                                                                                r.cid,
                                                                            "DELETE",
                                                                        );
                                                                        await load();
                                                                        N(
                                                                            "리뷰가 삭제되었습니다.",
                                                                        );
                                                                    },
                                                                );
                                                        }}
                                                    >
                                                        삭제
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </article>
                                ))}
                            </div>
                        ) : (
                            empty("작성한 리뷰가 없습니다.")
                        ))}
                    {tab === 5 &&
                        (questions.length ? (
                            <div className="mp-list">
                                {questions.map((q) => (
                                    <article className="mp-review" key={q.id}>
                                        <small>
                                            {q.course_title} / {q.title}
                                        </small>
                                        <div className="mp-question">
                                            <strong>{q.body}</strong>
                                            <span>
                                                {q.answer?.trim()
                                                    ? "답변 완료"
                                                    : "답변 대기"}
                                            </span>
                                        </div>
                                        <p>
                                            {q.answer ||
                                                "아직 등록된 답변이 없습니다."}
                                        </p>
                                        <a href={"#lesson/" + q.lid}>
                                            강의로 이동 ↗
                                        </a>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            empty("작성한 질문이 없습니다.")
                        ))}
                </section>
            </div>
        </main>
    );
}
