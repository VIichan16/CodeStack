import React, { useEffect, useState } from "react";
import "./admin-management.css";
const labels = { active: "정상", suspended: "정지", withdrawn: "강제탈퇴" };
export function MemberManagement({ data, api, reload }) {
    const [query, Q] = useState(""),
        [filter, F] = useState(""),
        [busy, B] = useState(false);

    const [showCreate, setShowCreate] = useState(false);
    const [createError, setCreateError] = useState("");

    async function createUser(e) {
        e.preventDefault();

        const form = new FormData(e.currentTarget);

        const payload = {
            name: form.get("name"),
            email: form.get("email"),
            phone: form.get("phone"),
            password: form.get("password"),
            passwordConfirm: form.get("passwordConfirm"),
            role: form.get("role"),
        };

        if (payload.password !== payload.passwordConfirm) {
            setCreateError("비밀번호가 일치하지 않습니다.");
            return;
        }

        if (
            payload.role === "admin" &&
            !confirm("관리자 권한을 가진 계정을 생성할까요?")
        )
            return;
        B(true);
        setCreateError("");

        try {
            await api("/admin/users", "POST", payload);
            setShowCreate(false);
            try {
                await reload();
                alert("계정이 생성되었습니다.");
            } catch (e) {
                alert(
                    "계정은 생성되었지만 회원 목록을 갱신하지 못했습니다. 새로고침해 주세요.",
                );
            }
        } catch (e) {
            setCreateError(e.message);
        } finally {
            B(false);
        }
    }
    async function change(u, status) {
        const reason = prompt(
            `${u.name} 회원 ${labels[status]} 처리 사유를 입력하세요.`,
        );
        if (!reason?.trim()) return;
        if (
            !confirm(
                status === "withdrawn"
                    ? "수강 기록, 질문, 리뷰, 시청 기록을 영구 삭제하고 계정을 차단합니다. 계속할까요?"
                    : `${labels[status]} 처리할까요?`,
            )
        )
            return;
        B(true);
        try {
            await api(`/admin/users/${u.id}/status`, "PUT", { status, reason });
            await reload();
        } catch (e) {
            alert(e.message);
        } finally {
            B(false);
        }
    }
    const users = (data?.users || []).filter(
        (u) =>
            (!filter || u.status === filter) &&
            `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase()),
    );
    return (
        <section className="am">
            <div className="am-toolbar">
                <h3>회원 관리</h3>
                <button
                    type="button"
                    className="dark"
                    disabled={busy}
                    onClick={() => {
                        setShowCreate(!showCreate);
                        setCreateError("");
                    }}
                >
                    {showCreate ? "닫기" : "+ 계정 생성"}
                </button>
            </div>
            <p>계정 상태 및 수강 내역을 관리합니다.</p>
            {showCreate && (
                <form className="am-editor" onSubmit={createUser}>
                    <h3>새로운 계정 생성</h3>
                    <label>
                        계정 유형
                        <select
                            name="role"
                            defaultValue="admin"
                            disabled={busy}
                        >
                            <option value="admin">관리자</option>
                            <option value="student">일반 수강자</option>
                        </select>
                    </label>
                    <label>
                        이름
                        <input
                            name="name"
                            placeholder="이름을 입력하세요"
                            required
                            disabled={busy}
                        />
                    </label>
                    <label>
                        이메일
                        <input
                            name="email"
                            type="email"
                            placeholder="example@email.com"
                            required
                            disabled={busy}
                        />
                    </label>
                    <label>
                        전화번호
                        <input
                            name="phone"
                            type="tel"
                            placeholder="01012345678"
                            required
                            disabled={busy}
                        />
                    </label>
                    <label>
                        비밀번호
                        <input
                            name="password"
                            type="password"
                            placeholder="영문, 숫자, 특수문자 포함 8자 이상"
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={128}
                            required
                            disabled={busy}
                        />
                    </label>
                    <label>
                        비밀번호 확인
                        <input
                            name="passwordConfirm"
                            type="password"
                            autoComplete="new-password"
                            required
                            disabled={busy}
                        />
                    </label>
                    {createError && (
                        <p role="alert" style={{ color: "#dc2626" }}>
                            {createError}
                        </p>
                    )}
                    <div className="am-actions">
                        <button type="submit" className="dark" disabled={busy}>
                            {busy ? "생성 중..." : "계정 생성"}
                        </button>
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                                setShowCreate(false);
                                setCreateError("");
                            }}
                        >
                            취소
                        </button>
                    </div>
                </form>
            )}
            <div className="am-toolbar">
                <input
                    placeholder="이름 또는 이메일 검색"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                />
                <select value={filter} onChange={(e) => F(e.target.value)}>
                    <option value="">전체 상태</option>
                    {Object.entries(labels).map(([k, v]) => (
                        <option key={k} value={k}>
                            {v}
                        </option>
                    ))}
                </select>
            </div>
            {users.map((u) => (
                <article className="am-card" key={u.id}>
                    <div>
                        <b>{u.name}</b>{" "}
                        <span className={"am-status " + u.status}>
                            {labels[u.status]}
                        </span>
                        <p>
                            {u.email} · {u.role}
                        </p>
                        <small>
                            {data.enrollments
                                .filter((x) => x.uid === u.id)
                                .map((x) => x.title)
                                .join(", ") || "수강 내역 없음"}
                        </small>
                        {u.moderation_reason && (
                            <p>처리 사유: {u.moderation_reason}</p>
                        )}
                    </div>
                    {u.role === "student" && u.status !== "withdrawn" && (
                        <div className="am-actions">
                            <button
                                disabled={busy}
                                onClick={() =>
                                    change(
                                        u,
                                        u.status === "active"
                                            ? "suspended"
                                            : "active",
                                    )
                                }
                            >
                                {u.status === "active"
                                    ? "회원 정지"
                                    : "정지 해제"}
                            </button>
                            <button
                                disabled={busy}
                                className="danger"
                                onClick={() => change(u, "withdrawn")}
                            >
                                강제탈퇴
                            </button>
                        </div>
                    )}
                </article>
            ))}
            {!users.length && <p>해당 회원이 없습니다.</p>}
        </section>
    );
}
const blank = {
    title: "",
    icon: "↗",
    steps: [],
    categories: [],
    position: 0,
    visible: true,
};
export function RoadmapManagement({ api, courses }) {
    const [items, S] = useState([]),
        [edit, E] = useState(null),
        [error, X] = useState(""),
        [busy, B] = useState(false);
    const load = () =>
        api("/admin/roadmaps")
            .then(S)
            .catch((e) => X(e.message));
    useEffect(() => {
        load();
    }, []);
    async function save(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const split = (k) =>
            String(f.get(k))
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean);
        B(true);
        X("");
        try {
            await api(
                "/admin/roadmaps" + (edit.id ? "/" + edit.id : ""),
                edit.id ? "PUT" : "POST",
                {
                    title: f.get("title"),
                    icon: f.get("icon"),
                    steps: split("steps"),
                    categories: split("categories"),
                    position: Number(f.get("position")),
                    visible: f.has("visible"),
                },
            );
            E(null);
            await load();
        } catch (e) {
            X(e.message);
        } finally {
            B(false);
        }
    }
    async function remove(id) {
        if (!confirm("로드맵을 삭제할까요? 연결된 강의는 삭제되지 않습니다."))
            return;
        try {
            await api("/admin/roadmaps/" + id, "DELETE");
            E(null);
            await load();
        } catch (e) {
            X(e.message);
        }
    }
    return (
        <section className="am">
            <div className="am-toolbar">
                <h3>메인페이지 로드맵 관리</h3>
                <button className="dark" onClick={() => E({ ...blank })}>
                    + 로드맵 추가
                </button>
            </div>
            {error && <p role="alert">{error}</p>}
            {edit && (
                <form
                    key={edit.id || "new"}
                    onSubmit={save}
                    className="am-editor"
                >
                    <h3>{edit.id ? "로드맵 수정" : "로드맵 등록"}</h3>
                    <label>
                        제목
                        <input
                            name="title"
                            required
                            maxLength={150}
                            defaultValue={edit.title}
                        />
                    </label>
                    <label>
                        아이콘
                        <input
                            name="icon"
                            required
                            maxLength={20}
                            defaultValue={edit.icon}
                        />
                    </label>
                    <label>
                        학습 단계 (쉼표 구분)
                        <input
                            name="steps"
                            required
                            defaultValue={edit.steps.join(", ")}
                        />
                    </label>
                    <label>
                        연결 카테고리 (쉼표 구분)
                        <input
                            name="categories"
                            required
                            defaultValue={edit.categories.join(", ")}
                        />
                    </label>
                    <small>
                        등록된 카테고리:{" "}
                        {[...new Set(courses.map((c) => c.category))].join(
                            ", ",
                        )}
                    </small>
                    <label>
                        표시 순서
                        <input
                            name="position"
                            type="number"
                            min="0"
                            max="9999"
                            required
                            defaultValue={edit.position}
                        />
                    </label>
                    <label>
                        <input
                            name="visible"
                            type="checkbox"
                            defaultChecked={!!edit.visible}
                        />{" "}
                        메인페이지에 표시
                    </label>
                    <div className="am-actions">
                        <button className="dark" disabled={busy}>
                            저장
                        </button>
                        <button type="button" onClick={() => E(null)}>
                            취소
                        </button>
                    </div>
                </form>
            )}
            {items.map((p) => (
                <article className="am-card" key={p.id}>
                    <div>
                        <b>
                            {p.icon}　{p.title}
                        </b>
                        <p>{p.steps.join(" → ")}</p>
                        <small>
                            {p.categories.join(", ")} · 순서 {p.position} ·{" "}
                            {p.visible ? "공개" : "숨김"}
                        </small>
                    </div>
                    <div className="am-actions">
                        <button onClick={() => E(p)}>수정</button>
                        <button className="danger" onClick={() => remove(p.id)}>
                            삭제
                        </button>
                    </div>
                </article>
            ))}
        </section>
    );
}
export function AuditManagement({ api }) {
    const [items, S] = useState([]),
        [error, E] = useState("");
    useEffect(() => {
        api("/admin/audit")
            .then(S)
            .catch((e) => E(e.message));
    }, []);
    return (
        <section className="am">
            <h3>회원 관리 활동 기록</h3>
            <p>최근 100건의 계정 상태 변경 기록입니다.</p>
            {error && <p>{error}</p>}
            {items.map((x) => (
                <article className="am-card" key={x.id}>
                    <div>
                        <b>
                            {labels[x.action] || x.action} · 회원 #{x.target}
                        </b>
                        <p>{x.reason}</p>
                        <small>
                            {x.actor_name || x.actor} ·{" "}
                            {new Date(x.created).toLocaleString("ko-KR")}
                        </small>
                    </div>
                </article>
            ))}
            {!items.length && <p>기록이 없습니다.</p>}
        </section>
    );
}
