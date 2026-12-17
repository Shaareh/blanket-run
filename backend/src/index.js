const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand, UpdateCommand } = require("@aws-sdk/lib-dynamodb");
const crypto = require("crypto");

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const table = process.env.TABLE_NAME;
const headers = {
  "content-type": "application/json",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "GET,POST,OPTIONS"
};

function response(statusCode, body) {
  return { statusCode, headers, body: JSON.stringify(body) };
}

function parseBody(event) {
  try { return JSON.parse(event.body || "{}"); }
  catch { return null; }
}

async function allRows(type) {
  const result = await db.send(new ScanCommand({
    TableName: table,
    FilterExpression: "begins_with(pk, :type)",
    ExpressionAttributeValues: { ":type": `${type}#` }
  }));
  return (result.Items || []).map(({ pk, sk, ...row }) => row);
}

async function save(type, row) {
  await db.send(new PutCommand({
    TableName: table,
    Item: { pk: `${type}#${row.id}`, sk: "DETAIL", ...row }
  }));
}

exports.handler = async event => {
  const method = event.requestContext?.http?.method || "GET";
  const path = event.rawPath || "/";
  if (method === "OPTIONS") return response(200, { ok: true });

  try {
    if (method === "GET" && path.endsWith("/dashboard")) {
      const [inventory, requests, deliveries] = await Promise.all([
        allRows("INVENTORY"), allRows("REQUEST"), allRows("DELIVERY")
      ]);
      return response(200, { inventory, requests, deliveries, mode: "aws" });
    }

    if (method === "POST" && path.endsWith("/inventory")) {
      const body = parseBody(event);
      if (!body || !String(body.item || "").trim() || !Number.isInteger(Number(body.quantity)) || Number(body.quantity) < 1) {
        return response(400, { message: "Enter a valid item name and quantity." });
      }
      const rows = await allRows("INVENTORY");
      const existing = rows.find(row => row.item.toLowerCase() === body.item.trim().toLowerCase());
      if (existing) {
        existing.quantity += Number(body.quantity);
        existing.category = body.category || existing.category;
        await save("INVENTORY", existing);
      } else {
        await save("INVENTORY", {
          id: crypto.randomUUID(), item: body.item.trim(), quantity: Number(body.quantity),
          unit: "pieces", category: body.category || "Other"
        });
      }
      return response(201, { message: "Donation added." });
    }

    if (method === "POST" && path.endsWith("/requests")) {
      const body = parseBody(event);
      if (!body || !String(body.shelter || "").trim() || !String(body.area || "").trim() ||
          !String(body.item || "").trim() || !Number.isInteger(Number(body.quantity)) || Number(body.quantity) < 1) {
        return response(400, { message: "Complete all shelter request fields with a valid quantity." });
      }
      await save("REQUEST", {
        id: crypto.randomUUID(), shelter: body.shelter.trim(), area: body.area.trim(),
        item: body.item.trim(), quantity: Number(body.quantity), status: "Pending",
        createdAt: new Date().toISOString().slice(0, 10)
      });
      return response(201, { message: "Shelter request added." });
    }

    const completeMatch = path.match(/\/requests\/([^/]+)\/complete$/);
    if (method === "POST" && completeMatch) {
      const id = decodeURIComponent(completeMatch[1]);
      const requestResult = await db.send(new GetCommand({
        TableName: table, Key: { pk: `REQUEST#${id}`, sk: "DETAIL" }
      }));
      const row = requestResult.Item;
      if (!row) return response(404, { message: "Request not found." });
      if (row.status === "Completed") return response(400, { message: "This request is already completed." });

      const inventory = await allRows("INVENTORY");
      const stock = inventory.find(item => item.item.toLowerCase() === row.item.toLowerCase());
      if (!stock || stock.quantity < row.quantity) return response(400, { message: `Not enough ${row.item} in inventory.` });

      stock.quantity -= row.quantity;
      row.status = "Completed";
      const delivery = {
        id: crypto.randomUUID(), shelter: row.shelter, item: row.item,
        quantity: row.quantity, date: new Date().toISOString().slice(0, 10)
      };
      await save("INVENTORY", stock);
      await save("REQUEST", row);
      await save("DELIVERY", delivery);
      return response(200, { message: "Delivery recorded and inventory updated." });
    }

    return response(404, { message: "Route not found." });
  } catch (error) {
    console.error(error);
    return response(500, { message: "Server error. Check the Lambda logs in AWS." });
  }
};
