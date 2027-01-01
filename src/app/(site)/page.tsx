import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { CourseGrid } from "@/components/course-card";
import { getViewer } from "@/features/auth/queries";
import { FeaturedTrail } from "@/features/catalog/featured-trail";
import { getCourse, getCourses } from "@/features/catalog/queries";

export default async function HomePage() {
  const [viewer, courses] = await Promise.all([getViewer(), getCourses({}, 3)]);
  const featured = courses[0] ? await getCourse(courses[0].slug) : null;
  return (
    <>
      <div className={`grid gap-12 ${featured ? "lg:grid-cols-[1fr_528px] lg:items-center lg:gap-16" : ""}`}>
        <div>
          <h1 className="text-display">Follow those <br />who&apos;ve been there.</h1>
          <p className="mt-6 mb-6 max-w-[34rem] text-lesson">
            Learncairn courses are clear, step-by-step paths, each built by someone who has already walked it.
          </p>
          <ButtonLink href="/courses" variant="primary">Browse courses</ButtonLink>
          {viewer ? null : (
            <p className="mt-6">Know a subject well? <Link href="/signup?role=instructor" className="link">Sign up to teach</Link></p>
          )}
        </div>
        {featured ? <FeaturedTrail course={featured} /> : null}
      </div>
      {courses.length > 0 ? (
        <section className="mt-16" aria-labelledby="recent">
          <h2 id="recent" className="mb-6 text-h2">Recent courses</h2>
          <CourseGrid courses={courses} heading="h3" />
        </section>
      ) : null}
    </>
  );
}
