import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request, { params }) {
    const { term } = await params;
    try {
        const cars = await prisma.car.findMany({
            where: {
                OR: [
                    {
                        model: {
                            contains: term,
                            mode: 'insensitive',
                        }
                    },
                    {
                        slug: {
                            contains: term,
                            mode: 'insensitive',
                        }
                    }
                ]
            },
        });
        return NextResponse.json(cars, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
