import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export async function GET(request) {
    const offset = +request.nextUrl.searchParams.get("offset") || 0;
    const limit = +request.nextUrl.searchParams.get("limit") || 10;

    const select = {
        id: true,
        model: true,
        price: true,
        description: true,
        slug: true,
        year: true,
        brand: true,
        color: true,
        tags: true,
        images: { select: { url: true } },
        user: {
            select: {
                id: true,
                email: true,
                fullName: true,
                isActive: true,
                roles: true,
            },
        },
    };

    try {
        const cars = await prisma.car.findMany({ select, take: limit, skip: offset });
        const formattedCars = cars.map(car => ({
            ...car,
            images: car.images.map(image => image.url),
        }));
        return NextResponse.json(formattedCars, { status: 200 });
    } catch (error) {
        console.log(error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function POST(request) {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) {
        return NextResponse.json({ error: "Unauthorized. Token expired or invalid." }, { status: 401 });
    }
    const token = authHeader.split(' ')[1] || authHeader;
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
        return NextResponse.json({ error: "Unauthorized. Token expired or invalid." }, { status: 401 });
    }
    try {
        const { model, price, description, slug, year, brand, color, tags, images } = await request.json();
        if (!model || price === undefined || !slug || year === undefined || !brand || !color || !tags || !images) {
            return NextResponse.json({ error: "Missing data" }, { status: 400 });
        }
        const car = await prisma.car.create({
            data: {
                model,
                price,
                description,
                slug,
                year,
                brand,
                color,
                tags,
                images: {
                    create: images.map(image => ({ url: image }))
                },
                userId: id,
            },
            include: {
                images: true,
            }
        });
        return NextResponse.json(car, { status: 201 });
    } catch (error) {
        console.error('Prisma error:', error);
        return NextResponse.json({ error: error.message || String(error), code: error.code || null }, { status: 500 });
    }
}
