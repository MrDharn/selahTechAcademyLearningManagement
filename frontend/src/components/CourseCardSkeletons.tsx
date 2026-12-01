/** Grey placeholder cards shown while courses load, so the page does not jump when the real cards arrive. */
export function CourseCardSkeletons({ cardCount = 6 }: { cardCount?: number }) {
  return (
    <div className="course-grid" aria-hidden="true">
      {Array.from({ length: cardCount }, (_unused, cardIndex) => (
        <div key={cardIndex} className="card course-card skeleton-card">
          <div className="skeleton skeleton--thumbnail" />
          <div className="course-card__body">
            <div className="skeleton skeleton--line skeleton--short" />
            <div className="skeleton skeleton--line skeleton--title" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line skeleton--medium" />
          </div>
        </div>
      ))}
    </div>
  );
}
