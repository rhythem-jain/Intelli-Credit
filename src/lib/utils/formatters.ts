export function formatINR(amount: number): string {
    if (amount >= 10000000) {
        return `₹${(amount / 10000000).toFixed(2)} Cr`
    } else if (amount >= 100000) {
        return `₹${(amount / 100000).toFixed(2)} L`
    }
    return `₹${amount.toLocaleString('en-IN')}`
}

export function formatINRCompact(amount: number): string {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`
    if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`
    return `₹${amount}`
}

export function validateGSTIN(gstin: string): boolean {
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
    return gstinRegex.test(gstin)
}

export function validatePAN(pan: string): boolean {
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
    return panRegex.test(pan)
}

export function validateCIN(cin: string): boolean {
    const cinRegex = /^[UL][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/
    return cinRegex.test(cin)
}

export function getFinancialYear(date: Date): string {
    const month = date.getMonth()
    const year = date.getFullYear()
    if (month >= 3) {
        return `${year}-${year + 1}`
    }
    return `${year - 1}-${year}`
}

export function getStateFromGSTIN(gstin: string): string {
    const stateCode = gstin.substring(0, 2)
    const stateMap: Record<string, string> = {
        '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab',
        '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana',
        '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
        '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh',
        '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram',
        '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam',
        '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha',
        '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
        '27': 'Maharashtra', '29': 'Karnataka', '32': 'Kerala',
        '33': 'Tamil Nadu', '36': 'Telangana', '37': 'Andhra Pradesh',
    }
    return stateMap[stateCode] || 'Unknown'
}

export function formatPercentage(value: number, decimals: number = 1): string {
    return `${value.toFixed(decimals)}%`
}

export function formatRatio(value: number): string {
    return value.toFixed(2)
}

export function getRiskColor(level: string): string {
    switch (level) {
        case 'critical': return 'text-red-500 bg-red-500/10'
        case 'high': return 'text-orange-500 bg-orange-500/10'
        case 'medium': return 'text-yellow-500 bg-yellow-500/10'
        case 'low': return 'text-green-500 bg-green-500/10'
        default: return 'text-gray-500 bg-gray-500/10'
    }
}

export function getDecisionColor(decision: string): string {
    switch (decision) {
        case 'approve': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
        case 'refer': return 'text-amber-400 bg-amber-500/10 border-amber-500/30'
        case 'reject': return 'text-red-400 bg-red-500/10 border-red-500/30'
        default: return 'text-gray-400 bg-gray-500/10'
    }
}

export function getStatusBadge(status: string): { label: string; className: string } {
    switch (status) {
        case 'pending': return { label: 'Pending', className: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' }
        case 'in_review': return { label: 'In Review', className: 'bg-blue-500/10 text-blue-400 border-blue-500/30' }
        case 'scored': return { label: 'Scored', className: 'bg-purple-500/10 text-purple-400 border-purple-500/30' }
        case 'completed': return { label: 'Completed', className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' }
        case 'rejected': return { label: 'Rejected', className: 'bg-red-500/10 text-red-400 border-red-500/30' }
        default: return { label: status, className: 'bg-gray-500/10 text-gray-400' }
    }
}
