import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="site-footer">
      <p>
        Made with <span className="heart" role="img" aria-label="love">❤</span> by{" "}
        <a href={site.builder.url} target="_blank" rel="noopener">{site.builder.name}</a>
        <span aria-hidden="true"> · </span>
        Concept by{" "}
        <a href={site.concept.url} target="_blank" rel="noopener author">{site.concept.name}</a>
      </p>
    </footer>
  );
}
