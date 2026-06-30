import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Boxes, ClipboardList, LayoutDashboard, Package, Plus, Trash2, Users } from "lucide-react";
import { api } from "./api/client";
import "./styles/app.css";

const emptyProduct = { name: "", sku: "", description: "", price: "", stock: "" };
const emptyCustomer = { first_name: "", last_name: "", email: "", phone: "", address: "" };

function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(value || 0));
}

function App() {
  const [active, setActive] = useState("dashboard");
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [stats, productRows, customerRows, orderRows] = await Promise.all([
        api.dashboard(),
        api.products(),
        api.customers(),
        api.orders(),
      ]);
      setDashboard(stats);
      setProducts(productRows);
      setCustomers(customerRows);
      setOrders(orderRows);
      setMessage("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "products", label: "Products", icon: Package },
    { id: "customers", label: "Customers", icon: Users },
    { id: "orders", label: "Orders", icon: ClipboardList },
    { id: "inventory", label: "Inventory", icon: Boxes },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1>Inventory Manager</h1>
        <nav>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button className={active === item.id ? "active" : ""} key={item.id} onClick={() => setActive(item.id)}>
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Flask + PostgreSQL + React</p>
            <h2>{navItems.find((item) => item.id === active)?.label}</h2>
          </div>
          <button className="refresh" onClick={loadData}>Refresh</button>
        </header>

        {message && <div className="alert">{message}</div>}
        {loading && <div className="muted">Loading data...</div>}

        {active === "dashboard" && <Dashboard stats={dashboard} />}
        {active === "products" && <Products products={products} reload={loadData} setMessage={setMessage} />}
        {active === "customers" && <Customers customers={customers} reload={loadData} setMessage={setMessage} />}
        {active === "orders" && (
          <Orders products={products} customers={customers} orders={orders} reload={loadData} setMessage={setMessage} />
        )}
        {active === "inventory" && <Inventory products={products} />}
      </main>
    </div>
  );
}

function Dashboard({ stats }) {
  const cards = [
    ["Products", stats?.products || 0],
    ["Customers", stats?.customers || 0],
    ["Orders", stats?.orders || 0],
    ["Low Stock", stats?.low_stock || 0],
    ["Inventory Value", money(stats?.inventory_value || 0)],
    ["Total Sales", money(stats?.sales || 0)],
  ];

  return (
    <section className="grid cards">
      {cards.map(([label, value]) => (
        <article className="stat-card" key={label}>
          <p>{label}</p>
          <strong>{value}</strong>
        </article>
      ))}
    </section>
  );
}

function Products({ products, reload, setMessage }) {
  const [form, setForm] = useState(emptyProduct);
  const [editingId, setEditingId] = useState(null);

  function edit(product) {
    setEditingId(product.id);
    setForm(product);
  }

  async function submit(event) {
    event.preventDefault();
    try {
      if (editingId) {
        await api.updateProduct(editingId, form);
      } else {
        await api.createProduct(form);
      }
      setForm(emptyProduct);
      setEditingId(null);
      await reload();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function remove(id) {
    try {
      await api.deleteProduct(id);
      await reload();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <section className="two-column">
      <form className="panel form" onSubmit={submit}>
        <h3>{editingId ? "Edit Product" : "Add Product"}</h3>
        <input placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="SKU code" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
        <input placeholder="Price" type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        <input placeholder="Stock quantity" type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
        <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button className="primary"><Plus size={16} /> Save Product</button>
      </form>

      <div className="panel">
        <h3>Products List</h3>
        <table>
          <thead><tr><th>Name</th><th>SKU</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>{product.name}</td>
                <td>{product.sku}</td>
                <td>{money(product.price)}</td>
                <td>{product.stock}</td>
                <td className="actions">
                  <button onClick={() => edit(product)}>Edit</button>
                  <button className="icon danger" onClick={() => remove(product.id)}><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Customers({ customers, reload, setMessage }) {
  const [form, setForm] = useState(emptyCustomer);
  const [editingId, setEditingId] = useState(null);

  function edit(customer) {
    setEditingId(customer.id);
    setForm(customer);
  }

  async function submit(event) {
    event.preventDefault();
    try {
      if (editingId) {
        await api.updateCustomer(editingId, form);
      } else {
        await api.createCustomer(form);
      }
      setForm(emptyCustomer);
      setEditingId(null);
      await reload();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function remove(id) {
    try {
      await api.deleteCustomer(id);
      await reload();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <section className="two-column">
      <form className="panel form" onSubmit={submit}>
        <h3>{editingId ? "Edit Customer" : "Add Customer"}</h3>
        <input placeholder="First name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        <input placeholder="Last name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        <input placeholder="Email address" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <textarea placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <button className="primary"><Plus size={16} /> Save Customer</button>
      </form>

      <div className="panel">
        <h3>Customers List</h3>
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Action</th></tr></thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td>{customer.name}</td>
                <td>{customer.email}</td>
                <td>{customer.phone}</td>
                <td className="actions">
                  <button onClick={() => edit(customer)}>Edit</button>
                  <button className="icon danger" onClick={() => remove(customer.id)}><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Orders({ products, customers, orders, reload, setMessage }) {
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState([{ product_id: "", quantity: 1 }]);

  const total = useMemo(() => {
    return items.reduce((sum, item) => {
      const product = products.find((row) => String(row.id) === String(item.product_id));
      return sum + Number(product?.price || 0) * Number(item.quantity || 0);
    }, 0);
  }, [items, products]);

  function changeItem(index, field, value) {
    const next = [...items];
    next[index] = { ...next[index], [field]: value };
    setItems(next);
  }

  async function submit(event) {
    event.preventDefault();
    try {
      await api.createOrder({ customer_id: customerId, items });
      setCustomerId("");
      setItems([{ product_id: "", quantity: 1 }]);
      await reload();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <section className="two-column">
      <form className="panel form" onSubmit={submit}>
        <h3>Create Order</h3>
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Select customer</option>
          {customers.map((customer) => <option value={customer.id} key={customer.id}>{customer.name}</option>)}
        </select>
        {items.map((item, index) => (
          <div className="order-row" key={index}>
            <select value={item.product_id} onChange={(e) => changeItem(index, "product_id", e.target.value)}>
              <option value="">Select product</option>
              {products.map((product) => (
                <option value={product.id} key={product.id}>{product.name} - Stock {product.stock}</option>
              ))}
            </select>
            <input type="number" min="1" value={item.quantity} onChange={(e) => changeItem(index, "quantity", e.target.value)} />
          </div>
        ))}
        <button type="button" onClick={() => setItems([...items, { product_id: "", quantity: 1 }])}>Add Item</button>
        <strong>Estimated Total: {money(total)}</strong>
        <button className="primary"><Plus size={16} /> Place Order</button>
      </form>

      <div className="panel">
        <h3>Orders List</h3>
        <table>
          <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Items</th></tr></thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>#{order.id}</td>
                <td>{order.customer_name}</td>
                <td>{money(order.total_amount)}</td>
                <td>{order.items.map((item) => `${item.product_name} x ${item.quantity}`).join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Inventory({ products }) {
  return (
    <section className="panel">
      <h3>Inventory Tracking</h3>
      <table>
        <thead><tr><th>Product</th><th>SKU</th><th>Stock</th><th>Status</th><th>Value</th></tr></thead>
        <tbody>
          {products.map((product) => {
            const status = product.stock === 0 ? "Out of stock" : product.stock <= 5 ? "Low stock" : "In stock";
            return (
              <tr key={product.id}>
                <td>{product.name}</td>
                <td>{product.sku}</td>
                <td>{product.stock}</td>
                <td><span className={`badge ${status === "In stock" ? "ok" : "warn"}`}>{status}</span></td>
                <td>{money(product.price * product.stock)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

createRoot(document.getElementById("root")).render(<App />);
