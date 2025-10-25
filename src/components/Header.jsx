export default function Header() {
  return (
    <header className="w-full max-w-4xl mb-6 sm:mb-8 flex flex-col items-center">
      {/* Smaller theme image */}
      <img
        alt="Top Theme Image"
        loading="eager"
        decoding="async"
        className="w-1/4 h-auto rounded-lg"
        sizes="25vw"
        // add image source
      />

      {/* H1 title between the two images */}
      {/* replace with couples' names */}
      <h1 className="css-1rhufvb">BRIDE &amp; GROOM</h1>

      {/* Couple image */}
      <img
        alt="Home Page Banner"
        loading="eager"
        width="4000"
        height="2003"
        decoding="async"
        className="w-full h-auto rounded-lg shadow-md"
        sizes="100vw"
        //add image source
      />
    </header>
  );
}
