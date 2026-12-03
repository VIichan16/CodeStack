const defaults = [
    [
        "Frontend Developer",
        "</>",
        ["HTML / CSS", "JavaScript", "React"],
        ["Frontend", "Design", "Language"],
    ],
    [
        "Backend Developer",
        "{ }",
        ["Language", "Server", "Database"],
        ["Backend", "Database", "Language"],
    ],
    ["Computer Science", "λ", ["자료구조", "알고리즘", "운영체제"], ["CS"]],
    ["DevOps & Cloud", "↗", ["Linux", "Docker", "Deployment"], ["DevOps"]],
];
export async function initManagement(q) {
    for (const [name, definition] of [
        ["status", "varchar(20) NOT NULL DEFAULT 'active'"],
        ["moderation_reason", "varchar(500) NULL"],
        ["session_version", "int NOT NULL DEFAULT 0"],
    ]) {
        if (!(await q(`SHOW COLUMNS FROM users LIKE '${name}'`)).length)
            await q(`ALTER TABLE users ADD COLUMN ${name} ${definition}`);
    }
    await q(
        `CREATE TABLE IF NOT EXISTS roadmaps(id int auto_increment primary key,title varchar(150) not null,icon varchar(20) not null,steps JSON not null,categories JSON not null,position int not null default 0,visible boolean not null default true)`,
    );
    await q(
        `CREATE TABLE IF NOT EXISTS admin_audit(id int auto_increment primary key,actor int not null,action varchar(40) not null,target varchar(150) not null,reason varchar(500),created timestamp default current_timestamp)`,
    );
    if (
        !(await q("select name from app_flags where name='roadmaps_seeded' "))
            .length
    ) {
        if (!(await q("select id from roadmaps limit 1")).length)
            for (const [
                i,
                [title, icon, steps, categories],
            ] of defaults.entries())
                await q(
                    "insert into roadmaps(title,icon,steps,categories,position) values($1,$2,$3,$4,$5)",
                    [
                        title,
                        icon,
                        JSON.stringify(steps),
                        JSON.stringify(categories),
                        i,
                    ],
                );
        await q("insert ignore into app_flags values('roadmaps_seeded')");
    }
}
export function managementRoutes(route, admin, q, db) {
    const list = async (all = false) =>
        (
            await q(
                "select * from roadmaps " +
                    (all ? "" : "where visible=1 ") +
                    "order by position,id",
            )
        ).map((x) => ({
            ...x,
            steps: typeof x.steps === "string" ? JSON.parse(x.steps) : x.steps,
            categories:
                typeof x.categories === "string"
                    ? JSON.parse(x.categories)
                    : x.categories,
        }));
    route("get", "/roadmaps", async (r, s) => s.json(await list()));
    route("get", "/admin/roadmaps", admin, async (r, s) =>
        s.json(await list(true)),
    );
    route("get", "/admin/audit", admin, async (r, s) =>
        s.json(
            await q(
                "select a.*,u.name actor_name from admin_audit a left join users u on u.id=a.actor order by a.id desc limit 100",
            ),
        ),
    );
    route("put", "/admin/users/:id/status", admin, async (r, s) => {
        const id = Number(r.params.id),
            { status, reason } = r.body;
        if (
            !Number.isSafeInteger(id) ||
            id < 1 ||
            !["active", "suspended", "withdrawn"].includes(status) ||
            typeof reason !== "string" ||
            !reason.trim() ||
            reason.length > 500
        )
            return s.status(400).json({ error: "상태와 사유를 확인하세요." });
        const c = await db.getConnection();
        try {
            await c.beginTransaction();
            const [[u]] = await c.query(
                "select id,role,status from users where id=? for update",
                [id],
            );
            if (
                !u ||
                u.role !== "student" ||
                id === r.session.user.id ||
                u.status === "withdrawn"
            ) {
                await c.rollback();
                return s
                    .status(409)
                    .json({ error: "변경할 수 없는 계정입니다." });
            }
            if (status === "withdrawn") {
                for (const table of [
                    "progress",
                    "questions",
                    "reviews",
                    "enrollments",
                    "favorites",
                    "lesson_completion",
                    "study_events",
                ])
                    await c.query(`delete from ${table} where uid=?`, [id]);
                // Retain a disabled identity to prevent re-registration with the same email/phone.
            }
            await c.query(
                "update users set status=?,moderation_reason=?,session_version=session_version+1 where id=?",
                [status, reason.trim(), id],
            );
            await c.query(
                "insert into admin_audit(actor,action,target,reason) values(?,?,?,?)",
                [r.session.user.id, status, String(id), reason.trim()],
            );
            await c.commit();
            s.json(true);
        } catch (e) {
            await c.rollback();
            throw e;
        } finally {
            c.release();
        }
    });
    const save = async (r, s) => {
        const { title, icon, steps, categories, position, visible } = r.body;
        const valid = (a, max) =>
            Array.isArray(a) &&
            a.length > 0 &&
            a.length <= 20 &&
            a.every(
                (x) => typeof x === "string" && x.trim() && x.length <= max,
            );
        if (
            typeof title !== "string" ||
            !title.trim() ||
            title.length > 150 ||
            typeof icon !== "string" ||
            !icon.trim() ||
            icon.length > 20 ||
            !valid(steps, 100) ||
            !valid(categories, 100) ||
            !Number.isInteger(position) ||
            position < 0 ||
            position > 9999 ||
            typeof visible !== "boolean"
        )
            return s.status(400).json({ error: "로드맵 입력값을 확인하세요." });
        const args = [
            title.trim(),
            icon.trim(),
            JSON.stringify(steps.map((x) => x.trim())),
            JSON.stringify(categories.map((x) => x.trim())),
            position,
            visible,
        ];
        if (r.params.id) {
            const result = await q(
                "update roadmaps set title=$1,icon=$2,steps=$3,categories=$4,position=$5,visible=$6 where id=$7",
                [...args, r.params.id],
            );
            if (!result.affectedRows) return s.sendStatus(404);
        } else
            await q(
                "insert into roadmaps(title,icon,steps,categories,position,visible) values($1,$2,$3,$4,$5,$6)",
                args,
            );
        s.json(true);
    };
    route("post", "/admin/roadmaps", admin, save);
    route("put", "/admin/roadmaps/:id", admin, save);
    route("delete", "/admin/roadmaps/:id", admin, async (r, s) => {
        await q("delete from roadmaps where id=$1", [r.params.id]);
        s.json(true);
    });
}
