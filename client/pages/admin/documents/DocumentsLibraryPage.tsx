import MarinaMappedSectionPage from "../marina/MarinaMappedSectionPage";

/** Host marina media / file library (choice 3B). */
export default function DocumentsLibraryPage() {
  return (
    <MarinaMappedSectionPage
      section="images"
      titleKey="admin.nav.documents.library"
      descriptionKey="admin.nav.documents.libraryDescription"
    />
  );
}
