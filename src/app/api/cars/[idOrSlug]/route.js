import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export async function GET(request, { params }) {
    const { idOrSlug } = await params;
    try {
        const car = await prisma.car.findFirst({
            where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
            select: {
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
            },
        });
        if (!car) {
            return NextResponse.json({ message: "Car not found" }, { status: 404 });
        }
        const formattedCar = {
            ...car,
            images: car.images.map((image) => image.url),
        };
        return NextResponse.json(formattedCar, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function PATCH(request, { params }) {
    const { idOrSlug } = await params;
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) {
        return NextResponse.json({ error: "Unauthorized. Token expired or invalid." }, { status: 401 });
    }
    const token = authHeader.split(' ')[1] || authHeader;
    const { id: idUser } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: idUser } });
    if (!user) {
        return NextResponse.json({ error: "Unauthorized. Token expired or invalid." }, { status: 401 });
    }
    try {
        const car = await prisma.car.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] }, include: { images: true } });
        if (!car) {
            return NextResponse.json({ message: "Car not found" }, { status: 404 });
        }
        const body = await request.json();
        const { model, price, description, slug, year, brand, color, tags, images = [] } = body;
        const updatedCar = await prisma.car.update({
            where: { id: car.id },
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
                    connectOrCreate: images.map(url => ({
                        where: { url },
                        create: { url }
                    })),
                },
                userId: idUser,
            },
            include: {
                images: true,
            }
        });
        return NextResponse.json(updatedCar, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function DELETE(request, { params }) {
    const { idOrSlug } = await params;
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) {
        return NextResponse.json({ error: "Unauthorized. Token expired or invalid." }, { status: 401 });
    }
    const token = authHeader.split(' ')[1] || authHeader;
    const { id: idUser } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: idUser } });
    if (!user) {
        return NextResponse.json({ error: "Unauthorized. Token expired or invalid." }, { status: 401 });
    }
    try {
        const car = await prisma.car.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] } });
        if (!car) {
            return NextResponse.json({ message: "Car not found" }, { status: 404 });
        }
        const deletedCar = await prisma.car.delete({
            where: { id: car.id },
            include: {
                images: true,
            }
        });
        return NextResponse.json(deletedCar, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
