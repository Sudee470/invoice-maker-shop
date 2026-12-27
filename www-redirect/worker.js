// Sends www.invoicemaker.shop to the same page on invoicemaker.shop
export default {
  fetch(request) {
    const url = new URL(request.url);
    url.protocol = "https:"; url.hostname = "invoicemaker.shop"; url.port = "";
    return Response.redirect(url.href, 301);
  }
};
