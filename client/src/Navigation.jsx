import React, { useLayoutEffect, useRef, useState } from "react";

const items = [
    {
        id: "courses",
        label: "강의 탐색",
        path: (
            <>
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 4 4" />
            </>
        ),
    },
    {
        id: "mine",
        label: "내 강의",
        path: (
            <>
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <path d="m10 8 5 4-5 4z" />
            </>
        ),
    },
    {
        id: "mypage",
        label: "마이페이지",
        path: (
            <>
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20v-2a7 7 0 0 1 14 0v2" />
            </>
        ),
    },
    {
        id: "admin",
        label: "관리자",
        path: (
            <>
                <path d="m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6z" />
                <path d="m9 12 2 2 4-4" />
            </>
        ),
    },
];
export default function Navigation({ page, me }) {
    const nav = useRef(null);
    const [indicator, setIndicator] = useState(null);
    const visible = items.filter(
        (item) =>
            item.id === "courses" ||
            (item.id === "admin" ? me?.role === "admin" : !!me),
    );
    const root = page.split("/")[0];
    const active =
        root === "course"
            ? "courses"
            : root === "learn" || root === "learning"
              ? "mine"
              : root;
    useLayoutEffect(() => {
        const el = nav.current;
        if (!el) return;
        const measure = () => {
            const link = el.querySelector('[aria-current="page"]');
            setIndicator(
                link
                    ? {
                          left: link.offsetLeft,
                          top: link.offsetTop,
                          width: link.offsetWidth,
                          height: link.offsetHeight,
                      }
                    : null,
            );
        };
        measure();
        const observer =
            typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(measure)
                : null;
        observer?.observe(el);
        el.querySelectorAll("a").forEach((link) => observer?.observe(link));
        window.addEventListener("resize", measure);
        return () => {
            observer?.disconnect();
            window.removeEventListener("resize", measure);
        };
    }, [active, !!me, me?.role]);
    return (
        <nav ref={nav} className="cs-navigation" aria-label="주 메뉴">
            <span
                aria-hidden="true"
                className="cs-nav-indicator"
                style={
                    indicator ? { ...indicator, opacity: 1 } : { opacity: 0 }
                }
            />
            {visible.map((item) => (
                <a
                    key={item.id}
                    href={`#${item.id}`}
                    aria-current={active === item.id ? "page" : undefined}
                >
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        {item.path}
                    </svg>
                    <span>{item.label}</span>
                </a>
            ))}
        </nav>
    );
}
