export default function Icon({ name, size = 18 }) {
  return <i className="icon" style={{ '--i': `url(${import.meta.env.BASE_URL}icons/${name}.svg)`, width: size, height: size }} />
}
