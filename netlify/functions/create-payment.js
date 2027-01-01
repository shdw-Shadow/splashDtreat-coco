import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async (request) => {
    if (request.method !== "POST") {
        return new Response(
            JSON.stringify({ error: "Method not allowed" }),
            { status: 405 }
        );
    }

    try {
        const body = await request.json();

        const {
            customerName,
            customerEmail,
            customerPhone,
            deliveryAddress,
            notes,
            items
        } = body;

        if (
            !customerName ||
            !customerEmail ||
            !customerPhone ||
            !deliveryAddress ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return new Response(
                JSON.stringify({ error: "Please provide all required details." }),
                { status: 400 }
            );
        }

        // Retrieve actual product prices from Supabase
        let total = 0;
        const orderItems = [];

        for (const item of items) {
            const quantity = Number(item.quantity);

            if (
                !item.id ||
                !Number.isInteger(quantity) ||
                quantity < 1
            ) {
                throw new Error("Invalid product or quantity.");
            }

            const { data: product, error } = await supabase
                .from("products")
                .select("id, name, price, is_available")
                .eq("id", item.id)
                .eq("is_available", true)
                .single();

           if (error || !product) {
    console.error("PRODUCT LOOKUP FAILED:", {
        requestedProductId: item.id,
        errorCode: error?.code,
        errorMessage: error?.message,
        errorDetails: error?.details
    });

    throw new Error("A selected product is unavailable.");
}

            const price = Number(product.price);
            const subtotal = price * quantity;

            total += subtotal;

            orderItems.push({
                product_id: product.id,
                product_name: product.name,
                quantity,
                unit_price: price,
                subtotal
            });
        }

        // Create customer order
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .insert({
                customer_name: customerName,
                customer_email: customerEmail,
                customer_phone: customerPhone,
                delivery_address: deliveryAddress,
                order_notes: notes || "",
                total_amount: total,
                payment_status: "pending",
                order_status: "pending"
            })
            .select()
            .single();

        if (orderError) {
            throw orderError;
        }

        // Save order products
        const itemsWithOrderId = orderItems.map(item => ({
            ...item,
            order_id: order.id
        }));

        const { error: itemsError } = await supabase
            .from("order_items")
            .insert(itemsWithOrderId);

        if (itemsError) {
            await supabase
                .from("orders")
                .delete()
                .eq("id", order.id);

            throw itemsError;
        }

        return new Response(
            JSON.stringify({
                message: "Order created successfully.",
                orderId: order.id,
                total: total
            }),
            {
                status: 200,
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );

    } catch (error) {
        console.error("Order creation error:", error);

        return new Response(
            JSON.stringify({
                error: "Unable to create your order."
            }),
            {
                status: 500,
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );
    }
};