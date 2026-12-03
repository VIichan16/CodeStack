export async function initLearning(q) {
    await q(
        `CREATE TABLE IF NOT EXISTS favorites(uid int,cid int,primary key(uid,cid),foreign key(uid) references users(id) on delete cascade,foreign key(cid) references courses(id) on delete cascade)`,
    );
    await q(
        `CREATE TABLE IF NOT EXISTS lesson_completion(uid int,lid int,primary key(uid,lid),foreign key(uid) references users(id) on delete cascade,foreign key(lid) references lessons(id) on delete cascade)`,
    );
    await q(
        `CREATE TABLE IF NOT EXISTS study_events(id varchar(36) primary key,uid int,lid int,day date,seconds double, index(uid,day),foreign key(uid) references users(id) on delete cascade,foreign key(lid) references lessons(id) on delete cascade)`,
    );
}
export function learningRoutes(route, auth, q) {
    route("get", "/favorites", auth, async (r, s) =>
        s.json(
            await q(
                "select c.id,c.title,c.teacher,c.category from favorites f join courses c on c.id=f.cid where f.uid=$1 order by c.id desc",
                [r.session.user.id],
            ),
        ),
    );
    route("put", "/favorites/:id", auth, async (r, s) => {
        const [c] = await q("select id from courses where id=$1", [
            r.params.id,
        ]);
        if (!c) return s.sendStatus(404);
        await q("insert ignore into favorites(uid,cid) values($1,$2)", [
            r.session.user.id,
            c.id,
        ]);
        s.json(true);
    });
    route("delete", "/favorites/:id", auth, async (r, s) => {
        await q("delete from favorites where uid=$1 and cid=$2", [
            r.session.user.id,
            r.params.id,
        ]);
        s.json(true);
    });
    route("post", "/study/:id", auth, async (r, s) => {
        const uid = r.session.user.id,
            lid = r.params.id;
        const [l] = await q(
            "select l.id from lessons l join enrollments e on e.cid=l.course and e.uid=$1 where l.id=$2 and l.kind='video'",
            [uid, lid],
        );
        if (!l) return s.sendStatus(403);
        const seconds = Number(r.body.seconds),
            event = String(r.body.event || "");
        if (
            !Number.isFinite(seconds) ||
            seconds < 0 ||
            seconds > 15 ||
            !/^[a-f0-9-]{36}$/i.test(event)
        )
            return s.sendStatus(400);
        if (seconds > 0)
            await q(
                "insert ignore into study_events(id,uid,lid,day,seconds) values($1,$2,$3,date(utc_timestamp()+interval 9 hour),$4)",
                [event, uid, lid, seconds],
            );
        if (r.body.completed === true)
            await q(
                "insert ignore into lesson_completion(uid,lid) values($1,$2)",
                [uid, lid],
            );
        s.json(true);
    });
    route("get", "/study", auth, async (r, s) => {
        const uid = r.session.user.id;
        const courses = await q(
            "select c.id,c.title,count(l.id) total,count(k.lid) completed from enrollments e join courses c on c.id=e.cid left join lessons l on l.course=c.id and l.kind='video' left join lesson_completion k on k.lid=l.id and k.uid=e.uid where e.uid=$1 group by c.id,c.title",
            [uid],
        );
        const days = await q(
            "select date_format(day,'%Y-%m-%d') day,sum(seconds) seconds from study_events where uid=$1 and day>=date(utc_timestamp()+interval 9 hour)-interval 6 day group by day",
            [uid],
        );
        s.json({ courses, days });
    });
}
