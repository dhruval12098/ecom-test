import * as catalog from "./catalog";
import * as content from "./content";
import * as customer from "./customer";
import * as orders from "./orders";

const ApiService = { ...catalog, ...content, ...customer, ...orders };

export default ApiService;
