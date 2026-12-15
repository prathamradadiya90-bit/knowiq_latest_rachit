package com.example.engine

/**
 * Deterministic Mulberry32 PRNG so any generated question or shuffle
 * can be exactly reproduced from its stored seed.
 */
class SeededRng(seed: Long) {
    private var state: UInt = (seed xor 0x9E3779B9L).toUInt()
    val initialSeed: Long = seed

    fun nextInt(): Int {
        state += 0x6D2B79F5u
        var t = state
        t = (t xor (t shr 15)) * (t or 1u)
        t = t xor (t + (t xor (t shr 7)) * (t or 61u))
        return (t xor (t shr 14)).toInt()
    }

    fun nextDouble(): Double {
        val v = nextInt().toLong() and 0xFFFFFFFFL
        return v.toDouble() / 4294967296.0
    }

    fun nextInt(bound: Int): Int {
        require(bound > 0) { "bound must be positive" }
        return ((nextDouble() * bound).toInt()).coerceIn(0, bound - 1)
    }

    fun nextIntRange(minInclusive: Int, maxInclusive: Int): Int {
        if (maxInclusive <= minInclusive) return minInclusive
        return minInclusive + nextInt(maxInclusive - minInclusive + 1)
    }

    fun <T> pick(list: List<T>): T = list[nextInt(list.size)]

    fun <T> shuffled(list: List<T>): List<T> {
        val copy = list.toMutableList()
        for (i in copy.lastIndex downTo 1) {
            val j = nextInt(i + 1)
            val tmp = copy[i]
            copy[i] = copy[j]
            copy[j] = tmp
        }
        return copy
    }
}
