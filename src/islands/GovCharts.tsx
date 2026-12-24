import { LineChart, type Series } from './LineChart';
import './parties.css';

type S = [number, number][];
interface Band { a: number; b: number; color: string; label: string }
/** Six national measures against the governments in office. Points sit at the middle of each year. */
export default function GovCharts({ growth, inflation, life, infant, literacy, women, population, bands }: Record<'growth' | 'inflation' | 'life' | 'infant' | 'literacy' | 'women' | 'population', S> & { bands: Band[] }) {
  const s = (id: string, name: string, data: S, color = 'var(--indigo)', dash = false): Series => ({ id, name, short: name, color, dash, data: data.map(([x, y]) => ({ x: x + 0.5, y })) });
  const cut = (d: S) => bands.filter((b) => b.b > d[0][0] && b.a < d.at(-1)![0] + 1).map((b) => ({ ...b, a: Math.max(b.a, d[0][0] + 0.5), b: Math.min(b.b, d.at(-1)![0] + 0.5) }));
  const one = (title: string, about: string, series: Series[], d: S, unit: string, digits = 1) => (
    <section className="gc"><h3>{title}</h3><p>{about}</p><LineChart title={title} series={series} xs={d.map((p) => p[0] + 0.5)} label={(x) => String(Math.floor(x))} unit={unit} height={250} digits={digits} bands={cut(d)} /></section>
  );
  return (
    <div className="gcs">
      {one('Economic growth', 'Yearly growth of real GDP, 1980 to 2025. International Monetary Fund tables.', [s('g', 'Growth', growth)], growth, '%')}
      {one('Consumer price inflation', 'Yearly rise in consumer prices, 1980 to 2025. International Monetary Fund tables.', [s('i', 'Inflation', inflation)], inflation, '%')}
      {one('Life expectancy at birth', 'Years a newborn could expect to live at the death rates of that year, 1950 to 2023. United Nations estimates.', [s('l', 'Years', life)], life, '')}
      {one('Infant deaths', 'Deaths before the first birthday for every 1,000 births, 1950 to 2023. United Nations estimates.', [s('m', 'Deaths', infant)], infant, '', 0)}
      {one('Literacy at each census', 'People who could read and write, 1951 to 2011, of those aged seven and over since 1981 and aged five and over before that.', [s('a', 'Everyone', literacy), s('w', 'Women', women, 'var(--terracotta)', true)], literacy, '%')}
      {one('Population at each census', 'Crore of people, 1951 to 2011. One crore is ten million. Counting for the next census is due in February 2027.', [s('p', 'Crore', population)], population, 'crore')}
    </div>
  );
}
