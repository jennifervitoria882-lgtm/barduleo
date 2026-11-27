/* Finalização estática: os dados do pedido são enviados pelo próprio cliente via WhatsApp. */
const cart = lerJSON("leoCart", []).filter(item => item && Number(item.quantity) > 0 && Number.isFinite(Number(item.price)));
const subtotal = cart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
const summary = document.getElementById("checkoutSummary");
const form = document.getElementById("checkoutForm");
const deliveryType = document.getElementById("deliveryType");
const addressFields = document.getElementById("addressFields");
const errorBox = document.getElementById("checkoutError");

function renderSummary() {
  summary.replaceChildren();
  if (!cart.length) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Seu carrinho está vazio. ";
    const a = document.createElement("a");
    a.href = "index.html#cardapio";
    a.textContent = "Voltar ao cardápio";
    p.appendChild(a);
    summary.appendChild(p);
    form.querySelector('button[type="submit"]').disabled = true;
    return;
  }
  cart.forEach(item => {
    const p = document.createElement("p");
    p.className = "checkout-item";
    p.textContent = `${item.quantity} × ${item.name} — ${money(item.price * item.quantity)} (${money(item.price)} cada)`;
    summary.appendChild(p);
  });
}
function toggleAddress() {
  const delivery = deliveryType.value === "delivery";
  addressFields.hidden = !delivery;
  ["street","number","neighborhood"].forEach(id => {
    document.getElementById(id).required = delivery;
  });
}
deliveryType.addEventListener("change", toggleAddress);
toggleAddress();
document.getElementById("checkoutSubtotal").textContent = money(subtotal);
renderSummary();

form.addEventListener("submit", event => {
  event.preventDefault();
  errorBox.textContent = "";
  if (!cart.length) {
    errorBox.textContent = "Seu carrinho está vazio. Adicione produtos antes de finalizar.";
    return;
  }
  if (!form.reportValidity()) return;
  if (deliveryType.value === "delivery" && subtotal < CONFIG.pedidoMinimo) {
    errorBox.textContent = `O pedido mínimo para delivery é ${money(CONFIG.pedidoMinimo)}.`;
    return;
  }
  const status = lojaStatus();
  if (CONFIG.bloquearForaDoHorario && !status.aberto) {
    errorBox.textContent = `No momento estamos fechados. ${status.msg} Você pode montar o pedido e enviá-lo durante o horário de funcionamento.`;
    return;
  }

  const name = document.getElementById("customerName").value.trim();
  const delivery = deliveryType.value === "delivery";
  const lines = [
    `*NOVO PEDIDO — ${CONFIG.nome.toUpperCase()}*`,
    "",
    `*Cliente:* ${name}`,
    `*Recebimento:* ${delivery ? "Delivery" : "Retirada no bar"}`
  ];
  if (delivery) {
    lines.push(`*Endereço:* ${document.getElementById("street").value.trim()}, ${document.getElementById("number").value.trim()}`);
    lines.push(`*Bairro:* ${document.getElementById("neighborhood").value.trim()}`);
    const complement = document.getElementById("complement").value.trim();
    const reference = document.getElementById("reference").value.trim();
    if (complement) lines.push(`*Complemento:* ${complement}`);
    if (reference) lines.push(`*Referência:* ${reference}`);
  }
  lines.push("", "*ITENS DO PEDIDO*");
  cart.forEach(item => {
    lines.push(`${item.quantity} × ${item.name}`);
    lines.push(`   ${money(item.price)} cada | ${money(item.price * item.quantity)}`);
  });
  lines.push("", `*TOTAL DOS PRODUTOS: ${money(subtotal)}*`);
  lines.push("*Taxa de entrega:* a confirmar pelo bar");
  const notes = document.getElementById("notes").value.trim();
  if (notes) lines.push("", `*Observações:* ${notes}`);
  lines.push("", "Enviado pelo cardápio online.");

  const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
  const whatsappWindow = window.open(url, "_blank");
  if (whatsappWindow) {
    whatsappWindow.opener = null;
    localStorage.removeItem("leoCart");
  } else {
    errorBox.textContent = "Não foi possível abrir o WhatsApp. Permita pop-ups para este site e tente novamente. Seu carrinho foi preservado.";
  }
});
