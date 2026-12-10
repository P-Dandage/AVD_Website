import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { catalogData } from '../components/productsCatalog';
import './Products.css';
import { usePageSEO } from '../hooks/usePageSEO';

// Reusable animation configuration
const ease = [0.22, 1, 0.36, 1];

function Reveal({ children, delay = 0, y = 30, className, once = true }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: once, amount: 0.1 }}
      transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : delay, ease }}
    >
      {children}
    </motion.div>
  );
}

/* =========================================================
   TECHNICAL SPECIFICATIONS  (spec table with icons)
   Reads the same "Label: value | Label: value" text you already
   have in productsCatalog.js, so no catalogue changes are needed.
   - "Label: value"                       -> a table row
   - "Label: BrandA / BrandB" (no digits) -> a row listing the options
   - text with no label                   -> one "Key features" row with tick tags
   ========================================================= */

const specIcons = {
  bolt: <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />,
  ruler: (<><path d="M3 17L17 3l4 4L7 21z" /><path d="M7 13l2 2M10 10l2 2M13 7l2 2" /></>),
  gauge: (<><path d="M3.5 17a9 9 0 1 1 17 0" /><path d="M12 14l4-5" /><circle cx="12" cy="14" r="1.4" /></>),
  target: (<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>),
  layers: (<><path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></>),
  weight: (<><path d="M6 8h12l2 13H4z" /><circle cx="12" cy="5" r="2.2" /></>),
  sliders: (<><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" /><path d="M1 14h6M9 8h6M17 16h6" /></>),
  cpu: (<><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" /><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" /></>),
  check: (<><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="M22 4L12 14.01l-3-3" /></>),
};

function SpecIcon({ name }) {
  return (
    <svg
      className="spec-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {specIcons[name] || specIcons.sliders}
    </svg>
  );
}

// Tidy typing in the catalogue text: 1500x3000mm -> 1500 × 3000 mm, 1.5kW - 20kW -> 1.5 kW – 20 kW
function prettifySpec(text) {
  return text
    .replace(/(\d)\s*[xX]\s*(?=\d)/g, '$1 × ')
    .replace(/(\d)\s*(kW|kw|KW|mm|m\/min|r\/min)/g, (_, d, u) => `${d} ${u.toLowerCase() === 'kw' ? 'kW' : u}`)
    .replace(/\s+-\s+/g, ' – ')
    .replace(/([A-Za-z])-(?=\d)/g, '$1 – ');
}

function pickIcon(label, value) {
  if (/source|controller|brand/i.test(label)) return 'cpu';
  if (/tonnage/i.test(label) || /\d\s*T\b/.test(value)) return 'weight';
  if (/speed/i.test(label)) return 'gauge';
  if (/accuracy|precision/i.test(label)) return 'target';
  if (/thickness/i.test(label)) return 'layers';
  if (/power|kw/i.test(label) || /kw/i.test(value)) return 'bolt';
  if (/table|width|length|size|height/i.test(label)) return 'ruler';
  return 'sliders';
}

function parseSpecs(text = '') {
  const rows = [];
  const features = [];

  text
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((part) => {
      const idx = part.indexOf(':');
      if (idx === -1) {
        features.push(prettifySpec(part.replace(/\s+/g, ' ')));
        return;
      }
      const label = part.slice(0, idx).replace(/\s+/g, ' ').trim().replace(/contoller/i, 'Controller');
      const rawValue = part.slice(idx + 1).replace(/\s+/g, ' ').trim();
      if (!rawValue) {
        features.push(label);
        return;
      }
      // "IPG / Raycus / Maxphotonics" (no numbers) -> one row listing the options
      if (rawValue.includes('/') && !/\d/.test(rawValue)) {
        const items = rawValue.split('/').map((s) => s.trim()).filter(Boolean);
        rows.push({ label, value: items.join(' / '), icon: pickIcon(label, rawValue) });
        return;
      }
      rows.push({ label, value: prettifySpec(rawValue), icon: pickIcon(label, rawValue) });
    });

  return { rows, features };
}

function SpecSheet({ specifications }) {
  const { rows, features } = parseSpecs(specifications);
  if (!rows.length && !features.length) return null;

  return (
    <section className="spec-sheet" aria-labelledby="spec-title">
      <h3 id="spec-title" className="spec-title">Technical Specifications</h3>

      <dl className="spec-list">
        {rows.map((r, i) => (
          <Reveal key={`${r.label}-${i}`} className="spec-row" delay={i * 0.05} y={12}>
            <dt><SpecIcon name={r.icon} />{r.label}</dt>
            <dd>{r.value}</dd>
          </Reveal>
        ))}

        {features.length > 0 && (
          <Reveal className="spec-row" delay={rows.length * 0.05} y={12}>
            <dt><SpecIcon name="check" />Key features</dt>
            <dd>
              <div className="spec-chips">
                {features.map((f) => (
                  <span className="spec-chip is-feature" key={f}>{f}</span>
                ))}
              </div>
            </dd>
          </Reveal>
        )}
      </dl>
    </section>
  );
}

export default function Products({ onOpenQuoteModal }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const selectedCategory = searchParams.get('category');
  const selectedMachine = searchParams.get('machine');

  const [detailedProduct, setDetailedProduct] = useState(null);

// Inside Products component:
usePageSEO({
  title: 'Sheet Metal Machinery & Products | AVD Machine Tools Pune',
  description:
    'Explore CNC Fiber Laser Cutting Machines, CNC Plasma Cutters, CNC/NC Press Brakes, Shearing Machines, Hydraulic Presses & Spares from AVD Machine Tools in Pune.',
  path: '/products',
});
  // Reset the detail view whenever the URL filters change
  useEffect(() => {
    setDetailedProduct(null);
  }, [selectedCategory, selectedMachine]);

  const activeMachineFromUrl = selectedMachine
    ? catalogData.find(
        (item) =>
          item.name.toLowerCase() === decodeURIComponent(selectedMachine).toLowerCase()
      )
    : null;

  const displayedProducts = selectedCategory
    ? catalogData.filter((item) => item.category === selectedCategory)
    : catalogData;

  const currentProductToShow = activeMachineFromUrl || detailedProduct;

  const categoryTitle = selectedCategory
    ? catalogData.find((c) => c.category === selectedCategory)?.categoryName
    : null;

  // Dynamically extract unique categories from catalogData for the filter pills
  const uniqueCategories = Array.from(new Set(catalogData.map(item => item.category)))
    .map(categoryKey => {
      const product = catalogData.find(item => item.category === categoryKey);
      return {
        id: categoryKey,
        name: product.categoryName
      };
    });

  // Open a product's detail view and bring it into view
  const openDetails = (product) => {
    setDetailedProduct(product);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dynamic page title
  useEffect(() => {
    if (currentProductToShow) {
      document.title = `${currentProductToShow.name} | AVD Machine Tools`;
    } else if (selectedCategory) {
      document.title = `${categoryTitle || 'Products'} | AVD Machine Tools`;
    } else {
      document.title = 'Industrial Machinery Catalog | AVD Machine Tools';
    }
  }, [currentProductToShow, selectedCategory, categoryTitle]);

  return (
    <div className="products-page-container">
      {currentProductToShow ? (
        /* ---------- DETAIL VIEW ---------- */
        <div className="product-detail-view-wrapper">
          <Reveal y={-10}>
            <button
              type="button"
              className="back-btn"
              onClick={() => {
                setDetailedProduct(null);
                // Keeps the category filter active if they go back
                navigate(selectedCategory ? `/products?category=${selectedCategory}` : '/products');
              }}
            >
              &larr; Back to Products
            </button>
          </Reveal>

          <div className="product-detail-grid">
            <Reveal className="product-detail-img-box" delay={0.1}>
              <img
                src={currentProductToShow.image}
                alt={currentProductToShow.name}
                width="800"
                height="600"
              />
            </Reveal>

            <Reveal className="product-detail-info" delay={0.2}>
              <span className="product-detail-category">
                {currentProductToShow.categoryName}
              </span>
              <h1 className="product-detail-title">{currentProductToShow.name}</h1>
              <p className="product-detail-desc">{currentProductToShow.description}</p>

              <SpecSheet specifications={currentProductToShow.specifications} />

              <Link
                to={`/contact?inquiry=${encodeURIComponent(currentProductToShow.name)}`}
                className="product-enquire-btn"
              >
                Inquire Now
              </Link>
            </Reveal>
          </div>
        </div>
      ) : (
        /* ---------- CATALOG VIEW ---------- */
        <div className="products-catalog-wrapper">
          <Reveal className="products-catalog-header" y={20}>
            <h1>{categoryTitle || (selectedCategory ? 'Our Products' : 'All Products Catalog')}</h1>
            <p>
              Explore high-precision machinery engineered for superior industrial
              performance.
            </p>
          </Reveal>

          {/* ---------- CATEGORY FILTER INDICATORS ---------- */}
          <Reveal className="product-category-filters" delay={0.1} y={15}>
            <button
              type="button"
              className={`category-pill ${!selectedCategory ? 'active' : ''}`}
              onClick={() => navigate('/products')}
            >
              All Products
            </button>
            {uniqueCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`category-pill ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => navigate(`/products?category=${cat.id}`)}
              >
                {cat.name}
              </button>
            ))}
          </Reveal>

          <div className="products-grid">
            {displayedProducts.map((product, index) => (
              /* Notice the delay calculation to stagger the cards row by row */
              <Reveal key={product.id} delay={(index % 4) * 0.1} y={30}>
                <article className="product-card">
                  <button
                    type="button"
                    className="product-card-img-container"
                    onClick={() => openDetails(product)}
                    aria-label={`View details of ${product.name}`}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      width="800"
                      height="600"
                    />
                  </button>

                  <div className="product-card-content">
                    <div className="product-card-text-group">
                      <span className="product-card-cat-label">{product.categoryName}</span>
                      <h3 className="product-card-title">{product.name}</h3>
                    </div>

                    <div className="product-card-actions">
                      <button
                        type="button"
                        onClick={() => openDetails(product)}
                        className="product-view-more-btn"
                      >
                        View More
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenQuoteModal(product.name)}
                        className="product-inquiry-btn"
                      >
                        Inquiry
                      </button>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}