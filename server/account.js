import { timingSafeEqual } from "node:crypto";
export function accountRoutes(route, auth, q, hash) {
    const fail = (s, error, status = 400) => s.status(status).json({ error });
    const verify = (password, stored) => {
        if (typeof password !== "string" || password.length > 128 || !stored)
            return false;
        const a = Buffer.from(hash(password, stored.split(":")[0])),
            b = Buffer.from(stored);
        return a.length === b.length && timingSafeEqual(a, b);
    };
    route("get", "/account", auth, async (r, s) => {
        const id = r.session.user.id;
        const [profile] = await q(
            "select id,name,email,phone,role from users where id=$1",
            [id],
        );
        const [courses, reviews, questions, progress] = await Promise.all([
            q(
                "select c.id,c.title,c.teacher,c.category from enrollments e join courses c on c.id=e.cid where e.uid=$1 order by c.id desc",
                [id],
            ),
            q(
                "select r.cid,r.score,r.body,c.title from reviews r join courses c on c.id=r.cid where r.uid=$1 order by r.cid desc",
                [id],
            ),
            q(
                "select a.id,a.lid,a.body,a.answer,l.title,c.title course_title from questions a join lessons l on l.id=a.lid join courses c on c.id=l.course where a.uid=$1 order by a.id desc",
                [id],
            ),
            q(
                "select l.id,l.title,c.title course_title,p.seconds from progress p join lessons l on l.id=p.lid join courses c on c.id=l.course join enrollments e on e.cid=c.id and e.uid=p.uid where p.uid=$1 and p.seconds>0 and l.kind='video' order by l.id desc",
                [id],
            ),
        ]);
        s.json({ profile, courses, reviews, questions, progress });
    });
    route("put", "/account/profile", auth, async (r, s) => {
        const { name, email, currentPassword } = r.body;
        const phone = String(r.body.phone || "").replace(/[- ]/g, "");
        if (
            typeof name !== "string" ||
            !name.trim() ||
            name.trim().length > 100 ||
            typeof email !== "string" ||
            email.length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
            (phone && !/^010\d{8}$/.test(phone))
        )
            return fail(s, "회원 정보를 확인하세요.");
        const id = r.session.user.id;
        const [u] = await q("select password from users where id=$1", [id]);
        if (!verify(currentPassword, u?.password))
            return fail(s, "현재 비밀번호가 올바르지 않습니다.", 403);
        try {
            const result = await q(
                "update users set name=$1,email=$2,phone=$3 where id=$4 and password=$5 and status='active'",
                [name.trim(), email.trim(), phone || null, id, u.password],
            );
            if (!result.affectedRows)
                return fail(s, "계정 상태를 확인하세요.", 409);
        } catch (e) {
            if (e.code === "ER_DUP_ENTRY")
                return fail(
                    s,
                    "이미 사용 중인 이메일 또는 전화번호입니다.",
                    409,
                );
            throw e;
        }
        r.session.user.name = name.trim();
        s.json(true);
    });
    route("put", "/account/password", auth, async (r, s) => {
        const { currentPassword, password, passwordConfirm } = r.body;
        if (
            typeof password !== "string" ||
            password.length < 8 ||
            password.length > 128 ||
            !/[a-z]/i.test(password) ||
            !/\d/.test(password) ||
            !/[^a-z0-9]/i.test(password) ||
            password !== passwordConfirm
        )
            return fail(
                s,
                "영문, 숫자, 특수문자를 포함한 8~128자 비밀번호를 입력하세요.",
            );
        const id = r.session.user.id;
        const [u] = await q("select password from users where id=$1", [id]);
        if (!verify(currentPassword, u?.password))
            return fail(s, "현재 비밀번호가 올바르지 않습니다.", 403);
        const result = await q(
            "update users set password=$1,session_version=session_version+1 where id=$2 and password=$3 and status='active'",
            [hash(password), id, u.password],
        );
        if (!result.affectedRows)
            return fail(s, "계정 상태를 확인하세요.", 409);
        r.session.destroy((err) =>
            err
                ? s.status(500).json({
                      error: "비밀번호는 변경되었습니다. 다시 로그인하세요.",
                  })
                : s.json(true),
        );
    });
    route("put", "/account/reviews/:cid", auth, async (r, s) => {
        const score = Number(r.body.score),
            body = r.body.body;
        if (
            !Number.isInteger(score) ||
            score < 1 ||
            score > 5 ||
            typeof body !== "string" ||
            !body.trim() ||
            body.length > 5000
        )
            return fail(s, "평점과 리뷰 내용을 확인하세요.");
        const result = await q(
            "update reviews set score=$1,body=$2 where uid=$3 and cid=$4",
            [score, body.trim(), r.session.user.id, r.params.cid],
        );
        if (!result.affectedRows)
            return fail(s, "리뷰를 찾을 수 없습니다.", 404);
        s.json(true);
    });
    route("delete", "/account/reviews/:cid", auth, async (r, s) => {
        await q("delete from reviews where uid=$1 and cid=$2", [
            r.session.user.id,
            r.params.cid,
        ]);
        s.json(true);
    });
}
